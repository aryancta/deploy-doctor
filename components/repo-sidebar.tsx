'use client';

import { useEffect, useState } from 'react';
import { useEvents } from '@/lib/use-events';
import { cn } from '@/lib/utils';
import { GitBranch } from 'lucide-react';

export type RepoSummary = {
  id: string;
  owner: string;
  name: string;
  defaultBranch: string;
  healthScore: number;
  failuresLast24h: number;
  lastRunStatus: string;
};

export function RepoSidebar({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [repos, setRepos] = useState<RepoSummary[]>([]);

  async function fetchRepos() {
    const r = await fetch('/api/repos');
    setRepos(await r.json());
  }
  useEffect(() => {
    fetchRepos();
  }, []);
  useEvents((type) => {
    if (['run.created', 'run.updated', 'pr.opened', 'rerun.success'].includes(type)) fetchRepos();
  });

  return (
    <aside className="w-64 border-r border-border bg-card/60 flex-shrink-0 flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Repositories</div>
        <button
          onClick={() => onSelect(null)}
          className={cn(
            'w-full text-left rounded-md px-3 py-2 text-sm transition',
            selected === null ? 'bg-secondary text-foreground' : 'hover:bg-secondary/60 text-muted-foreground'
          )}
        >
          <div className="flex items-center justify-between">
            <span>All repos</span>
            <span className="text-xs">{repos.length}</span>
          </div>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <ul className="p-2 space-y-0.5">
          {repos.map((r) => {
            const health =
              r.healthScore >= 85 ? 'bg-emerald-500' : r.healthScore >= 65 ? 'bg-amber-400' : 'bg-rose-500';
            const isSelected = selected === r.id;
            return (
              <li key={r.id}>
                <button
                  onClick={() => onSelect(r.id)}
                  className={cn(
                    'w-full rounded-md px-3 py-2 text-left text-sm transition',
                    isSelected ? 'bg-secondary' : 'hover:bg-secondary/50'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', health)} />
                    <span className="flex-1 min-w-0 truncate font-medium">{r.name}</span>
                    {r.failuresLast24h > 0 && (
                      <span className="text-[10px] rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                        {r.failuresLast24h}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <GitBranch className="h-3 w-3" />
                    {r.owner}/{r.name}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="p-3 border-t border-border text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Healthy</div>
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-400" /> Watch</div>
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-500" /> At risk</div>
      </div>
    </aside>
  );
}
