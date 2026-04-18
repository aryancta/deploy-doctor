import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const db = getDb();
  const url = new URL(req.url);
  const repoId = url.searchParams.get('repoId');
  const status = url.searchParams.get('status');
  const limit = Math.min(200, parseInt(url.searchParams.get('limit') || '50', 10));

  let sql = `SELECT r.id, r.repoId, r.branch, r.commitSha, r.commitMessage, r.author, r.authorAvatarUrl,
             r.status, r.scenarioKey, r.startedAt, r.finishedAt, r.durationMs,
             repo.owner as repoOwner, repo.name as repoName
             FROM runs r JOIN repos repo ON repo.id = r.repoId WHERE 1=1`;
  const params: any[] = [];
  if (repoId) { sql += ' AND r.repoId = ?'; params.push(repoId); }
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  sql += ' ORDER BY r.startedAt DESC LIMIT ?';
  params.push(limit);

  const rows = db.prepare(sql).all(...params);
  return NextResponse.json(rows);
}
