'use client';

import { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useEvents } from '@/lib/use-events';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, GitPullRequest, Clock, Zap } from 'lucide-react';
import { SlackPanel, SlackPanelCollapsed } from '@/components/slack-panel';
import { StatusPill } from '@/components/run-status';
import { CategoryBadge } from '@/components/category-badge';
import { timeAgo } from '@/lib/utils';

type Analytics = any;

const CATEGORY_COLORS: Record<string, string> = {
  flaky_test: '#f59e0b',
  dependency: '#38bdf8',
  config_yaml: '#a78bfa',
  infra_timeout: '#f43f5e',
  lint_type: '#94a3b8',
  build_error: '#fb7185',
};

const CATEGORY_LABELS: Record<string, string> = {
  flaky_test: 'Flaky',
  dependency: 'Deps',
  config_yaml: 'YAML',
  infra_timeout: 'Infra',
  lint_type: 'Lint/Type',
  build_error: 'Build',
};

export default function AnalyticsPage() {
  const [a, setA] = useState<Analytics | null>(null);
  const [recentFixes, setRecentFixes] = useState<any[]>([]);

  async function refetch() {
    const [an, runsRes] = await Promise.all([
      fetch('/api/analytics?rangeDays=14').then((r) => r.json()),
      fetch('/api/runs?limit=30').then((r) => r.json()),
    ]);
    setA(an);
    const fixed = runsRes.filter((r: any) => r.status === 'fix_proposed' || r.status === 'fixed').slice(0, 12);
    setRecentFixes(fixed);
  }
  useEffect(() => { refetch(); }, []);
  useEvents((t) => {
    if (['run.updated', 'pr.opened', 'rerun.success', 'fix.ready'].includes(t)) refetch();
  });

  if (!a) return <div className="p-6">Loading…</div>;

  const byCategoryData: any[] = [];
  for (let i = 0; i < a.rangeDays; i++) {
    const date = new Date(Date.now() - (a.rangeDays - 1 - i) * 24 * 60 * 60 * 1000);
    const row: any = { day: `${date.getMonth() + 1}/${date.getDate()}` };
    for (const cat of Object.keys(a.byCategory)) {
      row[cat] = a.byCategory[cat][i] ?? 0;
    }
    byCategoryData.push(row);
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-6xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Build Health Analytics</h1>
            <p className="text-sm text-muted-foreground">Rolling 14-day window across all connected repos.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi label="Runs Analyzed" value={a.runsAnalyzed} icon={Activity} tone="sky" />
            <Kpi label="Fixes Shipped" value={a.fixesShipped} icon={GitPullRequest} tone="emerald" />
            <Kpi label="Hours Saved" value={`${a.hoursSaved}h`} icon={Zap} tone="amber" delta="+ this week" big />
            <Kpi label="Avg Build Time" value={`${a.mttfMinutes}m`} icon={Clock} tone="emerald" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Failures by category — last {a.rangeDays} days</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={byCategoryData}>
                    <defs>
                      {Object.keys(CATEGORY_COLORS).map((c) => (
                        <linearGradient id={`g-${c}`} key={c} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CATEGORY_COLORS[c]} stopOpacity={0.7} />
                          <stop offset="95%" stopColor={CATEGORY_COLORS[c]} stopOpacity={0.05} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: '#0b1220', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                      labelStyle={{ color: '#e2e8f0' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} formatter={(v) => CATEGORY_LABELS[v] ?? v} />
                    {Object.keys(CATEGORY_COLORS).map((c) => (
                      <Area
                        key={c}
                        type="monotone"
                        dataKey={c}
                        stackId="1"
                        stroke={CATEGORY_COLORS[c]}
                        fill={`url(#g-${c})`}
                      />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top flakiest tests / signatures</CardTitle>
              </CardHeader>
              <CardContent>
                {a.flakiestTests.length === 0 ? (
                  <div className="text-sm text-muted-foreground py-8 text-center">
                    No flakes detected in this window.
                  </div>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={a.flakiestTests} layout="vertical" margin={{ left: 120 }}>
                        <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                        <XAxis type="number" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} allowDecimals={false} />
                        <YAxis
                          dataKey="name"
                          type="category"
                          tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 11 }}
                          width={130}
                        />
                        <Tooltip
                          contentStyle={{ background: '#0b1220', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                        />
                        <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">MTTF — Deploy Doctor on vs off</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={a.mttfTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                      <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} unit="m" />
                      <Tooltip
                        contentStyle={{ background: '#0b1220', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="withoutDD" stroke="#f43f5e" strokeWidth={2} name="Without DD" dot={false} />
                      <Line type="monotone" dataKey="withDD" stroke="#10b981" strokeWidth={2} name="With Deploy Doctor" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-muted-foreground mt-2">MTTF (mean time to fix), in minutes.</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent fixes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground border-b border-border">
                      <th className="py-2 pr-3">Run</th>
                      <th className="py-2 pr-3">Repo</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentFixes.map((r) => (
                      <tr key={r.id} className="border-b border-border/50 hover:bg-secondary/40">
                        <td className="py-2 pr-3">
                          <a href={`/runs/${r.id}`} className="hover:underline truncate block max-w-xs">
                            {r.commitMessage}
                          </a>
                        </td>
                        <td className="py-2 pr-3 text-muted-foreground">{r.repoOwner}/{r.repoName}</td>
                        <td className="py-2 pr-3"><StatusPill status={r.status} /></td>
                        <td className="py-2 pr-3 text-muted-foreground">{timeAgo(r.startedAt)}</td>
                      </tr>
                    ))}
                    {recentFixes.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-muted-foreground">No fixes yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <SlackPanel />
      <SlackPanelCollapsed />
    </div>
  );
}

function Kpi({
  label,
  value,
  icon: Icon,
  tone,
  delta,
  big,
}: {
  label: string;
  value: any;
  icon: any;
  tone: 'emerald' | 'sky' | 'amber';
  delta?: string;
  big?: boolean;
}) {
  const toneClass = tone === 'emerald' ? 'text-emerald-300' : tone === 'sky' ? 'text-sky-300' : 'text-amber-300';
  return (
    <div className={`rounded-xl border border-border bg-card p-5 ${big ? 'ring-1 ring-emerald-500/30' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className={`h-4 w-4 ${toneClass}`} />
      </div>
      <div className={`mt-2 font-bold ${big ? 'text-4xl' : 'text-3xl'}`}>{value}</div>
      {delta && <div className={`text-xs ${toneClass}`}>{delta}</div>}
    </div>
  );
}
