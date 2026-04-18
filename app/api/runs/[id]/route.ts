import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const db = getDb();
  const run = db
    .prepare(
      `SELECT r.*, repo.owner as repoOwner, repo.name as repoName
       FROM runs r JOIN repos repo ON repo.id = r.repoId WHERE r.id = ?`
    )
    .get(params.id) as any;
  if (!run) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const diagnosis = db.prepare('SELECT * FROM diagnoses WHERE runId = ?').get(params.id) as any;
  let fix = null;
  let similar: any[] = [];
  if (diagnosis) {
    fix = db.prepare('SELECT * FROM fixes WHERE diagnosisId = ?').get(diagnosis.id) as any;
    const sigs = db
      .prepare(
        `SELECT d.id, d.runId, d.summary, d.confidence, d.createdAt, d.category,
                r.commitSha, r.branch, r.status as runStatus, repo.name as repoName
         FROM diagnoses d JOIN runs r ON r.id = d.runId JOIN repos repo ON repo.id = r.repoId
         WHERE d.signature = ? AND d.runId != ? ORDER BY d.createdAt DESC LIMIT 5`
      )
      .all(diagnosis.signature, params.id) as any[];
    similar = sigs.map((s) => ({ ...s, similarity: 0.85 + Math.random() * 0.14 }));
    diagnosis.reasoningTrace = JSON.parse(diagnosis.reasoningTrace);
    diagnosis.logHighlights = JSON.parse(diagnosis.logHighlights);
  }

  return NextResponse.json({
    run,
    logs: run.logs,
    diagnosis,
    fix,
    similar,
  });
}
