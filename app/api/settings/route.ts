import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const s = db.prepare('SELECT * FROM settings WHERE id = 1').get() as any;
  return NextResponse.json({
    autoMerge: JSON.parse(s.autoMergeJson),
    confidenceThreshold: s.confidenceThreshold,
    slackChannel: s.slackChannel,
    webhookSecret: s.webhookSecret,
    lastWebhookAt: s.lastWebhookAt,
  });
}

const schema = z.object({
  autoMerge: z.record(z.boolean()).optional(),
  confidenceThreshold: z.number().min(0).max(1).optional(),
  slackChannel: z.string().optional(),
  regenerateSecret: z.boolean().optional(),
  reset: z.boolean().optional(),
});

export async function PUT(req: Request) {
  const db = getDb();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  if (parsed.data.reset) {
    db.exec(`DELETE FROM fixes; DELETE FROM diagnoses; DELETE FROM notifications; DELETE FROM runs; DELETE FROM repos;`);
    const { seedDemoData } = require('@/lib/seed');
    seedDemoData(db);
    return NextResponse.json({ ok: true, reset: true });
  }

  if (parsed.data.autoMerge !== undefined) {
    db.prepare('UPDATE settings SET autoMergeJson = ? WHERE id = 1').run(JSON.stringify(parsed.data.autoMerge));
  }
  if (parsed.data.confidenceThreshold !== undefined) {
    db.prepare('UPDATE settings SET confidenceThreshold = ? WHERE id = 1').run(parsed.data.confidenceThreshold);
  }
  if (parsed.data.slackChannel !== undefined) {
    db.prepare('UPDATE settings SET slackChannel = ? WHERE id = 1').run(parsed.data.slackChannel);
  }
  if (parsed.data.regenerateSecret) {
    db.prepare('UPDATE settings SET webhookSecret = ? WHERE id = 1').run('dd_whsec_' + nanoid(24));
  }
  return NextResponse.json({ ok: true });
}
