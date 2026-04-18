import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { broadcast } from '@/lib/events';
import { diagnoseRun, generateFix } from '@/lib/engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function verify(raw: string, sig: string | null, secret: string) {
  if (!sig) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get('x-hub-signature-256');
  const db = getDb();
  const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get() as any;
  const secret = settings?.webhookSecret ?? '';

  if (secret && !verify(raw, sig, secret)) {
    return NextResponse.json({ ok: false, error: 'invalid signature' }, { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid json' }, { status: 400 });
  }

  const wr = payload.workflow_run ?? payload;
  const repoFull = payload.repository?.full_name ?? 'unknown/unknown';
  const [owner, name] = repoFull.split('/');

  let repo = db.prepare('SELECT * FROM repos WHERE owner = ? AND name = ?').get(owner, name) as any;
  if (!repo) {
    const id = nanoid(12);
    db.prepare(
      'INSERT INTO repos (id, owner, name, defaultBranch, healthScore, createdAt) VALUES (?, ?, ?, ?, 85, ?)'
    ).run(id, owner ?? 'unknown', name ?? 'unknown', wr.head_branch ?? 'main', Date.now());
    repo = db.prepare('SELECT * FROM repos WHERE id = ?').get(id);
  }

  const runId = nanoid(12);
  const status =
    wr.conclusion === 'failure' || wr.status === 'failed' ? 'failed' :
    wr.conclusion === 'success' ? 'success' :
    wr.status === 'in_progress' ? 'running' : 'queued';

  const startedAt = wr.run_started_at ? Date.parse(wr.run_started_at) : Date.now();
  const finishedAt = wr.updated_at ? Date.parse(wr.updated_at) : (status === 'running' || status === 'queued' ? null : Date.now());
  const durationMs = finishedAt ? finishedAt - startedAt : null;

  db.prepare(
    `INSERT INTO runs (id, repoId, branch, commitSha, commitMessage, author, authorAvatarUrl, status, scenarioKey, startedAt, finishedAt, durationMs, logs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`
  ).run(
    runId,
    repo.id,
    wr.head_branch ?? 'main',
    wr.head_sha ?? 'unknown',
    wr.display_title ?? wr.name ?? 'GitHub Actions run',
    wr.actor?.login ?? payload.sender?.login ?? 'github',
    wr.actor?.avatar_url ?? payload.sender?.avatar_url ?? 'https://api.dicebear.com/7.x/identicon/svg?seed=gh',
    status,
    startedAt,
    finishedAt,
    durationMs,
    typeof payload.logs === 'string' ? payload.logs : JSON.stringify(payload, null, 2)
  );

  db.prepare('UPDATE settings SET lastWebhookAt = ? WHERE id = 1').run(Date.now());
  broadcast({ type: 'run.created', payload: { runId, status } });

  if (status === 'failed') {
    try {
      diagnoseRun(runId);
      const d = db.prepare('SELECT id FROM diagnoses WHERE runId = ?').get(runId) as { id: string } | undefined;
      if (d) generateFix(d.id);
    } catch {}
  }

  return NextResponse.json({ ok: true, runId });
}
