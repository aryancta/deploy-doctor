import { NextResponse } from 'next/server';
import { openPr } from '@/lib/engine';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    return NextResponse.json(openPr(params.id));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
