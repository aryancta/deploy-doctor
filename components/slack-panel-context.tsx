'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useEvents } from '@/lib/use-events';

type Notification = {
  id: string;
  runId: string | null;
  type: 'failure' | 'diagnosis' | 'fix' | 'rerun_success';
  text: string;
  ctas: { label: string; href: string }[];
  createdAt: number;
  readAt: number | null;
};

type Ctx = {
  open: boolean;
  setOpen: (v: boolean) => void;
  toggle: () => void;
  notifications: Notification[];
  unread: number;
  markAllRead: () => void;
};

const SlackCtx = createContext<Ctx | null>(null);

export function SlackPanelProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [lastRead, setLastRead] = useState<number>(() => {
    if (typeof window === 'undefined') return Date.now();
    const stored = Number(window.localStorage.getItem('dd_last_read') || 0);
    return stored || Date.now();
  });

  const refetch = useCallback(async () => {
    const res = await fetch('/api/notifications?limit=80');
    const data = await res.json();
    setNotifications(data);
  }, []);

  useEffect(() => { refetch(); }, [refetch]);

  useEvents((type) => {
    if (['run.created', 'run.updated', 'diagnosis.ready', 'fix.ready', 'pr.opened', 'rerun.success'].includes(type)) {
      refetch();
    }
  });

  const unread = notifications.filter((n) => n.createdAt > lastRead).length;

  const markAllRead = useCallback(() => {
    const now = Date.now();
    setLastRead(now);
    if (typeof window !== 'undefined') window.localStorage.setItem('dd_last_read', String(now));
  }, []);

  return (
    <SlackCtx.Provider
      value={{
        open,
        setOpen,
        toggle: () => setOpen((o) => !o),
        notifications,
        unread,
        markAllRead,
      }}
    >
      {children}
    </SlackCtx.Provider>
  );
}

export function useSlackPanel() {
  const c = useContext(SlackCtx);
  if (!c) throw new Error('useSlackPanel outside provider');
  return c;
}
