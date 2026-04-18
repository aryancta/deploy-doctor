import type Database from 'better-sqlite3';
import { nanoid } from 'nanoid';
import { SCENARIOS, SCENARIO_LIST, type Scenario } from './scenarios';

const AUTHORS = [
  { name: 'Aryan Choudhary', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=aryan' },
  { name: 'Priya Patel', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=priya' },
  { name: 'Jamal Reed', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=jamal' },
  { name: 'Mika Tanaka', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=mika' },
  { name: 'Carlos Ramos', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=carlos' },
];

const DEMO_REPOS = [
  { owner: 'acme', name: 'checkout-service', defaultBranch: 'main', healthScore: 82 },
  { owner: 'acme', name: 'web-app', defaultBranch: 'main', healthScore: 67 },
  { owner: 'acme', name: 'infra', defaultBranch: 'main', healthScore: 94 },
  { owner: 'acme', name: 'marketing-site', defaultBranch: 'main', healthScore: 73 },
  { owner: 'acme', name: 'etl-pipeline', defaultBranch: 'main', healthScore: 88 },
];

function sha() {
  return nanoid(40).toLowerCase().replace(/[^a-f0-9]/g, 'a').slice(0, 40);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function hoursAgo(h: number) {
  return Date.now() - h * 60 * 60 * 1000;
}

export function seedDemoData(db: Database.Database) {
  const now = Date.now();

  const settingsRow = db.prepare('SELECT id FROM settings WHERE id = 1').get();
  if (!settingsRow) {
    db.prepare(
      'INSERT INTO settings (id, autoMergeJson, confidenceThreshold, slackChannel, webhookSecret, lastWebhookAt) VALUES (1, ?, ?, ?, ?, NULL)'
    ).run(
      JSON.stringify({
        flaky_test: true,
        dependency: false,
        config_yaml: false,
        infra_timeout: false,
        lint_type: true,
        build_error: false,
      }),
      0.85,
      '#deploy-doctor',
      'dd_whsec_' + nanoid(24)
    );
  }

  const insertRepo = db.prepare(
    'INSERT INTO repos (id, owner, name, defaultBranch, healthScore, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const repoIds: Record<string, string> = {};
  for (const r of DEMO_REPOS) {
    const id = nanoid(12);
    insertRepo.run(id, r.owner, r.name, r.defaultBranch, r.healthScore, now - 1000 * 60 * 60 * 24 * 30);
    repoIds[r.name] = id;
  }

  const insertRun = db.prepare(
    `INSERT INTO runs (id, repoId, branch, commitSha, commitMessage, author, authorAvatarUrl, status, scenarioKey, startedAt, finishedAt, durationMs, logs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertDiag = db.prepare(
    `INSERT INTO diagnoses (id, runId, category, summary, confidence, reasoningTrace, logHighlights, signature, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertFix = db.prepare(
    `INSERT INTO fixes (id, diagnosisId, patch, prTitle, prBody, prUrl, prNumber, status, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertNotif = db.prepare(
    `INSERT INTO notifications (id, runId, type, text, ctas, createdAt, readAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  function addRun(opts: {
    repoName: string;
    scenario: Scenario | null;
    status: 'success' | 'failed' | 'fix_proposed' | 'fixed';
    hoursAgoStarted: number;
    durationSec: number;
    withFix?: boolean;
  }) {
    const repoId = repoIds[opts.repoName]!;
    const startedAt = hoursAgo(opts.hoursAgoStarted);
    const durationMs = opts.durationSec * 1000;
    const finishedAt = startedAt + durationMs;
    const author = pick(AUTHORS);
    const commit = sha();
    const branch = opts.scenario ? pick(opts.scenario.branches) : pick(['main', 'develop', 'feat/ui']);
    const message = opts.scenario
      ? pick(opts.scenario.commitMessages)
      : pick(['chore: housekeeping', 'feat: nightly sync', 'fix: small tweak', 'docs: update readme']);
    const logs = opts.scenario ? opts.scenario.logs({ commit, branch }) : `All checks passed. commit ${commit}`;
    const runId = nanoid(12);
    insertRun.run(
      runId,
      repoId,
      branch,
      commit,
      message,
      author.name,
      author.avatar,
      opts.status,
      opts.scenario?.key ?? null,
      startedAt,
      finishedAt,
      durationMs,
      logs
    );

    if (opts.scenario && (opts.status === 'failed' || opts.status === 'fix_proposed' || opts.status === 'fixed')) {
      const diagId = nanoid(12);
      insertDiag.run(
        diagId,
        runId,
        opts.scenario.category,
        opts.scenario.summary,
        opts.scenario.confidence,
        JSON.stringify(opts.scenario.reasoning),
        JSON.stringify(opts.scenario.highlights),
        opts.scenario.signature,
        finishedAt + 2000
      );

      insertNotif.run(
        nanoid(12),
        runId,
        'failure',
        `:rotating_light: Build failed on ${opts.repoName}@${branch}: ${message}`,
        JSON.stringify([{ label: 'View Run', href: `/runs/${runId}` }]),
        finishedAt + 500,
        null
      );
      insertNotif.run(
        nanoid(12),
        runId,
        'diagnosis',
        `:hospital: Diagnosed: ${opts.scenario.summary}`,
        JSON.stringify([
          { label: 'View Diagnosis', href: `/runs/${runId}?tab=diagnosis` },
          { label: 'Open Fix PR', href: `/runs/${runId}?tab=fix` },
        ]),
        finishedAt + 3000,
        null
      );

      if (opts.withFix || opts.status === 'fix_proposed' || opts.status === 'fixed') {
        const fixId = nanoid(12);
        const status = opts.status === 'fixed' ? 'merged' : 'opened';
        const prNumber = 1000 + Math.floor(Math.random() * 400);
        insertFix.run(
          fixId,
          diagId,
          opts.scenario.patch,
          opts.scenario.prTitle,
          opts.scenario.prBody,
          `https://github.com/${'acme'}/${opts.repoName}/pull/${prNumber}`,
          prNumber,
          status,
          finishedAt + 5000
        );
        insertNotif.run(
          nanoid(12),
          runId,
          'fix',
          `:wrench: Fix PR #${prNumber} opened: ${opts.scenario.prTitle}`,
          JSON.stringify([{ label: 'View PR', href: `/runs/${runId}?tab=fix` }]),
          finishedAt + 6000,
          null
        );
        if (opts.status === 'fixed') {
          insertNotif.run(
            nanoid(12),
            runId,
            'rerun_success',
            `:white_check_mark: Re-run green after fix — saved ~18m`,
            JSON.stringify([{ label: 'View Run', href: `/runs/${runId}` }]),
            finishedAt + 9000,
            null
          );
        }
      }
    }
  }

  addRun({ repoName: 'checkout-service', scenario: SCENARIOS.flaky_jest, status: 'fixed', hoursAgoStarted: 26, durationSec: 18, withFix: true });
  addRun({ repoName: 'web-app', scenario: SCENARIOS.npm_peer_dep, status: 'fix_proposed', hoursAgoStarted: 20, durationSec: 22, withFix: true });
  addRun({ repoName: 'infra', scenario: SCENARIOS.invalid_yaml, status: 'fixed', hoursAgoStarted: 48, durationSec: 2, withFix: true });
  addRun({ repoName: 'marketing-site', scenario: SCENARIOS.docker_oom, status: 'fix_proposed', hoursAgoStarted: 9, durationSec: 410, withFix: true });
  addRun({ repoName: 'web-app', scenario: SCENARIOS.eslint_error, status: 'fixed', hoursAgoStarted: 64, durationSec: 12, withFix: true });
  addRun({ repoName: 'web-app', scenario: SCENARIOS.typescript_error, status: 'failed', hoursAgoStarted: 3, durationSec: 45 });
  addRun({ repoName: 'etl-pipeline', scenario: SCENARIOS.python_import, status: 'fix_proposed', hoursAgoStarted: 5, durationSec: 14, withFix: true });
  addRun({ repoName: 'checkout-service', scenario: SCENARIOS.flaky_jest, status: 'fixed', hoursAgoStarted: 76, durationSec: 19, withFix: true });
  addRun({ repoName: 'checkout-service', scenario: SCENARIOS.flaky_jest, status: 'failed', hoursAgoStarted: 1, durationSec: 20 });
  addRun({ repoName: 'web-app', scenario: SCENARIOS.eslint_error, status: 'fix_proposed', hoursAgoStarted: 2, durationSec: 11, withFix: true });

  for (let i = 0; i < 24; i++) {
    addRun({
      repoName: pick(DEMO_REPOS).name,
      scenario: null,
      status: 'success',
      hoursAgoStarted: 1 + Math.floor(Math.random() * 120),
      durationSec: 40 + Math.floor(Math.random() * 180),
    });
  }

  for (let i = 0; i < 6; i++) {
    const sc = pick(SCENARIO_LIST);
    addRun({
      repoName: pick(DEMO_REPOS).name,
      scenario: sc,
      status: i % 2 === 0 ? 'fixed' : 'fix_proposed',
      hoursAgoStarted: 24 + Math.floor(Math.random() * 240),
      durationSec: 20 + Math.floor(Math.random() * 120),
      withFix: true,
    });
  }
}
