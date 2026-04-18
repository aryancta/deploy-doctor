import { nanoid } from 'nanoid';
import { registerClient, unregisterClient } from '@/lib/events';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const encoder = new TextEncoder();
  const id = nanoid(8);

  const stream = new ReadableStream({
    start(controller) {
      const send = (evt: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${evt}\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      send('hello', { id, ts: Date.now() });
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {}
      }, 15000);

      registerClient({
        id,
        send,
        close: () => {
          clearInterval(heartbeat);
          try { controller.close(); } catch {}
        },
      });
    },
    cancel() {
      unregisterClient(id);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
