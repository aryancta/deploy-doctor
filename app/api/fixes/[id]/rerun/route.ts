import { NextResponse } from 'next/server';
import { simulateRerun } from '@/lib/engine';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    return NextResponse.json(simulateRerun(params.id));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
