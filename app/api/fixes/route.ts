import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateFix } from '@/lib/engine';

export const dynamic = 'force-dynamic';

const schema = z.object({ diagnosisId: z.string() });

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  try {
    return NextResponse.json(generateFix(parsed.data.diagnosisId));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
