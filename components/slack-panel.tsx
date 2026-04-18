'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ChevronRight, Hash, Stethoscope } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSlackPanel } from './slack-panel-context';
import { Button } from './ui/button';
import { timeAgo } from '@/lib/utils';

function renderEmoji(text: string) {
  return text
    .replace(':rotating_light:', '🚨')
    .replace(':hospital:', '🏥')
    .replace(':wrench:', '🔧')
    .replace(':white_check_mark:', '✅');
}

export function SlackPanel() {
  const { open, setOpen, notifications, markAllRead } = useSlackPanel();

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => markAllRead(), 800);
      return () => clearTimeout(t);
    }
  }, [open, markAllRead]);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="slack"
          initial={{ x: 360, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
          className="w-[360px] border-l border-border bg-card flex flex-col"
        >
          <div className="flex items-center justify-between px-4 h-12 border-b border-border">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">deploy-doctor</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Collapse panel">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-3">
            {notifications.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-10">No messages yet.</div>
            )}
            {notifications.map((n) => (
              <div key={n.id} className="flex gap-3 rounded-lg border border-border/60 bg-background/50 p-3">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-300">
                  <Stethoscope className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold">Deploy Doctor</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-sm leading-snug">{renderEmoji(n.text)}</p>
                  {n.ctas.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {n.ctas.map((c, i) => (
                        <Button key={i} asChild size="sm" variant="secondary">
                          <Link href={c.href}>{c.label}</Link>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
            {notifications.length} messages · mock Slack
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export function SlackPanelCollapsed() {
  const { open, setOpen, unread } = useSlackPanel();
  if (open) return null;
  return (
    <button
      onClick={() => setOpen(true)}
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-xl hover:bg-secondary"
    >
      <Hash className="h-4 w-4" />
      <span className="text-sm">#deploy-doctor</span>
      {unread > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-medium text-white">
          {unread}
        </span>
      )}
    </button>
  );
}
