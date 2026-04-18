import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const db = getDb();
  const url = new URL(req.url);
  const limit = Math.min(200, parseInt(url.searchParams.get('limit') || '50', 10));
  const rows = db
    .prepare('SELECT * FROM notifications ORDER BY createdAt DESC LIMIT ?')
    .all(limit) as any[];
  return NextResponse.json(
    rows.map((r) => ({ ...r, ctas: JSON.parse(r.ctas || '[]') }))
  );
}
