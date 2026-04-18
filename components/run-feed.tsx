'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { useEvents } from '@/lib/use-events';
import { StatusPill, statusMeta } from '@/components/run-status';
import { formatDuration, shortSha, timeAgo, cn } from '@/lib/utils';
import { GitBranch, GitCommit, ArrowRight } from 'lucide-react';

export type Run = {
  id: string;
  repoId: string;
  repoOwner: string;
  repoName: string;
  branch: string;
  commitSha: string;
  commitMessage: string;
  author: string;
  authorAvatarUrl: string;
  status: string;
  startedAt: number;
  finishedAt: number | null;
  durationMs: number | null;
};

export function RunFeed({ repoId }: { repoId: string | null }) {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRuns = useCallback(async () => {
    const q = repoId ? `?repoId=${encodeURIComponent(repoId)}&limit=60` : '?limit=60';
    const r = await fetch(`/api/runs${q}`);
    const data = await r.json();
    setRuns(data);
    setLoading(false);
  }, [repoId]);

  useEffect(() => {
    setLoading(true);
    fetchRuns();
  }, [fetchRuns]);

  useEvents((type) => {
    if (['run.created', 'run.updated', 'pr.opened', 'rerun.success', 'diagnosis.ready', 'fix.ready'].includes(type)) {
      fetchRuns();
    }
  });

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Live Run Feed</h1>
            <p className="text-sm text-muted-foreground">
              Streaming {runs.length} runs via Server-Sent Events
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Live
          </div>
        </div>

        {loading && <div className="text-sm text-muted-foreground">Loading…</div>}

        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {runs.map((r) => {
              const m = statusMeta(r.status);
              const isFailed = r.status === 'failed';
              return (
                <motion.div
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 26 }}
                >
                  <Link
                    href={`/runs/${r.id}`}
                    className={cn(
                      'group flex items-center gap-4 rounded-xl border bg-card px-4 py-3 transition-all hover:border-emerald-500/40 hover:bg-card/80',
                      isFailed ? 'border-rose-500/40 animate-pulse-red' : 'border-border'
                    )}
                  >
                    <span className={cn('h-2.5 w-2.5 flex-shrink-0 rounded-full', m.dot)} />
                    <img
                      src={r.authorAvatarUrl}
                      alt={r.author}
                      className="h-8 w-8 rounded-full border border-border"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">
                          {r.repoOwner}/{r.repoName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <GitBranch className="h-3 w-3" />
                          {r.branch}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-mono">
                          <GitCommit className="h-3 w-3" />
                          {shortSha(r.commitSha)}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground truncate">{r.commitMessage}</div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                        <span>{r.author}</span>
                        <span>·</span>
                        <span>{formatDuration(r.durationMs)}</span>
                        <span>·</span>
                        <span>{timeAgo(r.startedAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={r.status} />
                      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
