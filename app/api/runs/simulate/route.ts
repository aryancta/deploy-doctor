import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { simulateScenarioRun } from '@/lib/engine';

export const dynamic = 'force-dynamic';

const schema = z.object({
  repoId: z.string().optional(),
  scenarioKey: z.enum([
    'flaky_jest',
    'npm_peer_dep',
    'invalid_yaml',
    'docker_oom',
    'eslint_error',
    'typescript_error',
    'python_import',
  ]),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  let repoId = parsed.data.repoId;
  if (!repoId) {
    const db = getDb();
    const any = db.prepare('SELECT id FROM repos ORDER BY name LIMIT 1').get() as { id: string };
    repoId = any.id;
  }

  const result = simulateScenarioRun(repoId, parsed.data.scenarioKey);
  return NextResponse.json(result);
}
