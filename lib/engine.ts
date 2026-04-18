import { nanoid } from 'nanoid';
import type Database from 'better-sqlite3';
import { getDb, type Diagnosis, type Fix, type Run } from './db';
import { SCENARIOS, SCENARIO_LIST, type Scenario, type ScenarioKey } from './scenarios';
import { broadcast } from './events';

export type DiagnoseResult = {
  diagnosisId: string;
  category: Diagnosis['category'];
  summary: string;
  confidence: number;
  reasoningTrace: string[];
  logHighlights: { line: number; text: string }[];
};

function pickScenarioFromLogs(logs: string): Scenario {
  const lower = logs.toLowerCase();
  if (lower.includes('exceeded timeout of') && lower.includes('jest')) return SCENARIOS.flaky_jest;
  if (lower.includes('eresolve') || lower.includes('peer dep')) return SCENARIOS.npm_peer_dep;
  if (lower.includes('workflow') && lower.includes('mapping values')) return SCENARIOS.invalid_yaml;
  if (lower.includes('heap out of memory') || lower.includes('exit code 137')) return SCENARIOS.docker_oom;
  if (lower.includes('no-unused-vars') || lower.includes('eslint')) return SCENARIOS.eslint_error;
  if (lower.includes('ts2322') || lower.includes('ts2339')) return SCENARIOS.typescript_error;
  if (lower.includes('modulenotfounderror')) return SCENARIOS.python_import;
  return SCENARIOS.flaky_jest;
}

export function diagnoseRun(runId: string): DiagnoseResult {
  const db = getDb();
  const run = db.prepare('SELECT * FROM runs WHERE id = ?').get(runId) as Run | undefined;
  if (!run) throw new Error('run not found');

  const existing = db.prepare('SELECT * FROM diagnoses WHERE runId = ?').get(runId) as Diagnosis | undefined;
  if (existing) {
    return {
      diagnosisId: existing.id,
      category: existing.category,
      summary: existing.summary,
      confidence: existing.confidence,
      reasoningTrace: JSON.parse(existing.reasoningTrace),
      logHighlights: JSON.parse(existing.logHighlights),
    };
  }

  const scenario = run.scenarioKey && SCENARIOS[run.scenarioKey as ScenarioKey]
    ? SCENARIOS[run.scenarioKey as ScenarioKey]
    : pickScenarioFromLogs(run.logs);

  const priorCount = (db
    .prepare('SELECT COUNT(*) as c FROM diagnoses WHERE signature = ?')
    .get(scenario.signature) as { c: number }).c;

  const boost = Math.min(0.06, priorCount * 0.015);
  const confidence = Math.min(0.99, scenario.confidence + boost);

  const diagId = nanoid(12);
  const reasoning = [...scenario.reasoning];
  if (priorCount > 0) reasoning.push(`Repo memory: this signature has appeared ${priorCount} time(s) before — boosting confidence.`);

  db.prepare(
    `INSERT INTO diagnoses (id, runId, category, summary, confidence, reasoningTrace, logHighlights, signature, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    diagId,
    runId,
    scenario.category,
    scenario.summary,
    confidence,
    JSON.stringify(reasoning),
    JSON.stringify(scenario.highlights),
    scenario.signature,
    Date.now()
  );

  db.prepare(
    'INSERT INTO notifications (id, runId, type, text, ctas, createdAt, readAt) VALUES (?, ?, ?, ?, ?, ?, NULL)'
  ).run(
    nanoid(12),
    runId,
    'diagnosis',
    `:hospital: Diagnosed: ${scenario.summary}`,
    JSON.stringify([
      { label: 'View Diagnosis', href: `/runs/${runId}?tab=diagnosis` },
      { label: 'Open Fix PR', href: `/runs/${runId}?tab=fix` },
    ]),
    Date.now()
  );

  broadcast({
    type: 'diagnosis.ready',
    payload: { runId, diagnosisId: diagId, category: scenario.category, summary: scenario.summary, confidence },
  });

  return {
    diagnosisId: diagId,
    category: scenario.category,
    summary: scenario.summary,
    confidence,
    reasoningTrace: reasoning,
    logHighlights: scenario.highlights,
  };
}

export function generateFix(diagnosisId: string) {
  const db = getDb();
  const diag = db.prepare('SELECT * FROM diagnoses WHERE id = ?').get(diagnosisId) as Diagnosis | undefined;
  if (!diag) throw new Error('diagnosis not found');

  const existing = db.prepare('SELECT * FROM fixes WHERE diagnosisId = ?').get(diagnosisId) as Fix | undefined;
  if (existing) {
    return {
      fixId: existing.id,
      patch: existing.patch,
      prTitle: existing.prTitle,
      prBody: existing.prBody,
    };
  }

  const scenario =
    SCENARIO_LIST.find((s) => s.signature === diag.signature) ?? SCENARIOS.flaky_jest;

  const fixId = nanoid(12);
  db.prepare(
    `INSERT INTO fixes (id, diagnosisId, patch, prTitle, prBody, prUrl, prNumber, status, createdAt)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, 'proposed', ?)`
  ).run(fixId, diagnosisId, scenario.patch, scenario.prTitle, scenario.prBody, Date.now());

  broadcast({
    type: 'fix.ready',
    payload: { fixId, runId: diag.runId, prTitle: scenario.prTitle },
  });

  return { fixId, patch: scenario.patch, prTitle: scenario.prTitle, prBody: scenario.prBody };
}

export function openPr(fixId: string) {
  const db = getDb();
  const fix = db.prepare('SELECT * FROM fixes WHERE id = ?').get(fixId) as Fix | undefined;
  if (!fix) throw new Error('fix not found');
  const diag = db.prepare('SELECT * FROM diagnoses WHERE id = ?').get(fix.diagnosisId) as Diagnosis;
  const run = db.prepare('SELECT * FROM runs WHERE id = ?').get(diag.runId) as Run;
  const repo = db.prepare('SELECT * FROM repos WHERE id = ?').get(run.repoId) as { owner: string; name: string };

  const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get() as any;
  const autoMergeCats = JSON.parse(settings.autoMergeJson);
  const threshold = settings.confidenceThreshold ?? 0.85;
  const shouldAutoMerge = !!autoMergeCats[diag.category] && diag.confidence >= threshold;

  const prNumber = 2000 + Math.floor(Math.random() * 999);
  const prUrl = `https://github.com/${repo.owner}/${repo.name}/pull/${prNumber}`;
  const status = shouldAutoMerge ? 'auto_merged' : 'opened';

  db.prepare('UPDATE fixes SET prUrl = ?, prNumber = ?, status = ? WHERE id = ?').run(
    prUrl,
    prNumber,
    status,
    fixId
  );
  db.prepare('UPDATE runs SET status = ? WHERE id = ?').run(
    status === 'auto_merged' ? 'fixed' : 'fix_proposed',
    run.id
  );

  db.prepare(
    'INSERT INTO notifications (id, runId, type, text, ctas, createdAt, readAt) VALUES (?, ?, ?, ?, ?, ?, NULL)'
  ).run(
    nanoid(12),
    run.id,
    'fix',
    `:wrench: ${status === 'auto_merged' ? 'Auto-merged' : 'Fix PR opened'} #${prNumber}: ${fix.prTitle}`,
    JSON.stringify([{ label: 'View PR', href: `/runs/${run.id}?tab=fix` }]),
    Date.now()
  );

  broadcast({ type: 'pr.opened', payload: { fixId, runId: run.id, prUrl, prNumber, status } });
  broadcast({ type: 'run.updated', payload: { runId: run.id, status: status === 'auto_merged' ? 'fixed' : 'fix_proposed' } });
  return { prUrl, prNumber, status };
}

export function simulateRerun(fixId: string) {
  const db = getDb();
  const fix = db.prepare('SELECT * FROM fixes WHERE id = ?').get(fixId) as Fix | undefined;
  if (!fix) throw new Error('fix not found');
  const diag = db.prepare('SELECT * FROM diagnoses WHERE id = ?').get(fix.diagnosisId) as Diagnosis;
  const run = db.prepare('SELECT * FROM runs WHERE id = ?').get(diag.runId) as Run;

  const newId = nanoid(12);
  const duration = 22000 + Math.floor(Math.random() * 20000);
  const now = Date.now();
  db.prepare(
    `INSERT INTO runs (id, repoId, branch, commitSha, commitMessage, author, authorAvatarUrl, status, scenarioKey, startedAt, finishedAt, durationMs, logs)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'success', ?, ?, ?, ?, ?)`
  ).run(
    newId,
    run.repoId,
    run.branch,
    run.commitSha.slice(0, 38) + '01',
    `${fix.prTitle} (re-run after Deploy Doctor fix)`,
    run.author,
    run.authorAvatarUrl,
    run.scenarioKey,
    now - duration,
    now,
    duration,
    `> Re-run triggered by Deploy Doctor fix PR.\nAll checks passed in ${(duration / 1000).toFixed(1)}s.\nCI is green.`
  );

  db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('fixed', run.id);
  db.prepare(
    'INSERT INTO notifications (id, runId, type, text, ctas, createdAt, readAt) VALUES (?, ?, ?, ?, ?, ?, NULL)'
  ).run(
    nanoid(12),
    run.id,
    'rerun_success',
    `:white_check_mark: Re-run green for ${run.branch} — fix worked in ${(duration / 1000).toFixed(1)}s`,
    JSON.stringify([{ label: 'View Run', href: `/runs/${run.id}` }]),
    Date.now()
  );

  broadcast({ type: 'rerun.success', payload: { newRunId: newId, runId: run.id, durationMs: duration } });
  broadcast({ type: 'run.updated', payload: { runId: run.id, status: 'fixed' } });
  return { newRunId: newId, status: 'success' as const, durationMs: duration };
}

export function simulateScenarioRun(repoId: string, scenarioKey: ScenarioKey) {
  const db = getDb();
  const scenario = SCENARIOS[scenarioKey];
  if (!scenario) throw new Error('unknown scenario');
  const repo = db.prepare('SELECT * FROM repos WHERE id = ?').get(repoId) as any;
  if (!repo) throw new Error('repo not found');

  const runId = nanoid(12);
  const commit = scenario.signature + nanoid(12);
  const branch = scenario.branches[0] ?? 'main';
  const logs = scenario.logs({ commit, branch });
  const startedAt = Date.now();

  db.prepare(
    `INSERT INTO runs (id, repoId, branch, commitSha, commitMessage, author, authorAvatarUrl, status, scenarioKey, startedAt, finishedAt, durationMs, logs)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'running', ?, ?, NULL, NULL, ?)`
  ).run(
    runId,
    repoId,
    branch,
    commit,
    scenario.commitMessages[0] ?? 'chore: inject demo failure',
    'Aryan Choudhary',
    'https://api.dicebear.com/7.x/identicon/svg?seed=aryan',
    scenario.key,
    startedAt,
    logs
  );

  broadcast({
    type: 'run.created',
    payload: { runId, repoId, branch, commitSha: commit, status: 'running', scenarioKey },
  });

  // Schedule run -> failed after ~1.5s
  setTimeout(() => {
    try {
      const db2 = getDb();
      const finished = Date.now();
      const dur = finished - startedAt;
      db2.prepare('UPDATE runs SET status = ?, finishedAt = ?, durationMs = ? WHERE id = ?').run(
        'failed',
        finished,
        dur,
        runId
      );
      db2.prepare(
        'INSERT INTO notifications (id, runId, type, text, ctas, createdAt, readAt) VALUES (?, ?, ?, ?, ?, ?, NULL)'
      ).run(
        nanoid(12),
        runId,
        'failure',
        `:rotating_light: Build failed on ${repo.name}@${branch}: ${scenario.commitMessages[0]}`,
        JSON.stringify([{ label: 'View Run', href: `/runs/${runId}` }]),
        Date.now()
      );
      broadcast({ type: 'run.updated', payload: { runId, status: 'failed' } });

      setTimeout(() => {
        try {
          diagnoseRun(runId);
          setTimeout(() => {
            try {
              const d = getDb().prepare('SELECT id FROM diagnoses WHERE runId = ?').get(runId) as { id: string };
              if (d) generateFix(d.id);
            } catch {}
          }, 900);
        } catch {}
      }, 900);
    } catch {}
  }, 1400);

  return { runId };
}
