import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const repos = db.prepare('SELECT * FROM repos ORDER BY name').all() as any[];
  const out = repos.map((r) => {
    const failures24h = (db
      .prepare(`SELECT COUNT(*) as c FROM runs WHERE repoId = ? AND startedAt >= ? AND status IN ('failed','fix_proposed','fixed')`)
      .get(r.id, Date.now() - 24 * 60 * 60 * 1000) as { c: number }).c;
    const lastRun = db
      .prepare('SELECT status FROM runs WHERE repoId = ? ORDER BY startedAt DESC LIMIT 1')
      .get(r.id) as { status: string } | undefined;
    return {
      id: r.id,
      owner: r.owner,
      name: r.name,
      defaultBranch: r.defaultBranch,
      healthScore: r.healthScore,
      failuresLast24h: failures24h,
      lastRunStatus: lastRun?.status ?? 'unknown',
    };
  });
  return NextResponse.json(out);
}
