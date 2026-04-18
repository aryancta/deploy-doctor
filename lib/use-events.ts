'use client';
import { useEffect, useRef } from 'react';

export type EventHandler = (type: string, data: any) => void;

export function useEvents(onEvent: EventHandler) {
  const ref = useRef(onEvent);
  ref.current = onEvent;

  useEffect(() => {
    const es = new EventSource('/api/events');
    const types = [
      'run.created',
      'run.updated',
      'diagnosis.ready',
      'fix.ready',
      'pr.opened',
      'rerun.success',
      'notification',
    ];
    const handlers: Record<string, (e: MessageEvent) => void> = {};
    for (const t of types) {
      handlers[t] = (e: MessageEvent) => {
        try {
          ref.current(t, JSON.parse(e.data));
        } catch {}
      };
      es.addEventListener(t, handlers[t] as EventListener);
    }
    return () => {
      for (const t of types) es.removeEventListener(t, handlers[t] as EventListener);
      es.close();
    };
  }, []);
}
