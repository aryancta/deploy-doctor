import { NextResponse } from 'next/server';
import { z } from 'zod';
import { diagnoseRun } from '@/lib/engine';

export const dynamic = 'force-dynamic';

const schema = z.object({ runId: z.string() });

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  try {
    const result = diagnoseRun(parsed.data.runId);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
