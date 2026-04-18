'use client';

import { useCallback, useEffect, useState } from 'react';
import { useEvents } from '@/lib/use-events';
import { Activity, CheckCircle2, GitPullRequest, Clock } from 'lucide-react';

type Analytics = {
  runsAnalyzed: number;
  fixesShipped: number;
  hoursSaved: number;
  mttfMinutes: number;
};

export function KpiStrip() {
  const [a, setA] = useState<Analytics | null>(null);

  const fetchIt = useCallback(async () => {
    const res = await fetch('/api/analytics?rangeDays=1');
    setA(await res.json());
  }, []);
  useEffect(() => { fetchIt(); }, [fetchIt]);
  useEvents((t) => {
    if (['run.created', 'run.updated', 'pr.opened', 'rerun.success', 'fix.ready'].includes(t)) fetchIt();
  });

  const tiles = [
    { label: 'Runs Today', value: a?.runsAnalyzed ?? '—', icon: Activity, tone: 'text-sky-300' },
    { label: 'Fixes Shipped', value: a?.fixesShipped ?? '—', icon: GitPullRequest, tone: 'text-emerald-300' },
    { label: 'Hours Saved', value: a ? `${a.hoursSaved}h` : '—', icon: Clock, tone: 'text-amber-300' },
    { label: 'Avg Build Time', value: a ? `${a.mttfMinutes}m` : '—', icon: CheckCircle2, tone: 'text-emerald-300' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 border-t border-border p-4 bg-card/40">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-lg border border-border/60 bg-background/40 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">{t.label}</span>
            <t.icon className={`h-4 w-4 ${t.tone}`} />
          </div>
          <div className="mt-1 text-2xl font-bold">{t.value}</div>
        </div>
      ))}
    </div>
  );
}
