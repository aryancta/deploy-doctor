'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, GitBranch, GitCommit, Clock, Sparkles, History, Loader2, FileText, Wrench, Bot } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusPill } from '@/components/run-status';
import { LogViewer } from '@/components/log-viewer';
import { FixPrPanel } from '@/components/fix-pr-panel';
import { CategoryBadge } from '@/components/category-badge';
import { SlackPanel, SlackPanelCollapsed } from '@/components/slack-panel';
import { formatDuration, shortSha, timeAgo } from '@/lib/utils';

type RunDetail = any;

export default function RunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const initialTab = sp.get('tab') ?? 'logs';
  const [data, setData] = useState<RunDetail | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [tab, setTab] = useState(initialTab);

  async function refetch() {
    const r = await fetch(`/api/runs/${id}`, { cache: 'no-store' });
    if (r.ok) setData(await r.json());
  }
  useEffect(() => { refetch(); }, [id]);

  async function runDiagnosis() {
    setDiagnosing(true);
    await fetch('/api/diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: id }),
    });
    await refetch();
    setDiagnosing(false);
    setTab('diagnosis');
  }

  if (!data) {
    return (
      <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> <span className="ml-2">Loading run…</span>
      </div>
    );
  }

  const run = data.run;
  const diagnosis = data.diagnosis;
  const fix = data.fix;
  const similar = data.similar ?? [];

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-5xl mx-auto p-6 space-y-5">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to feed
            </Link>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{run.repoOwner}/{run.repoName}</span>
                    <span>·</span>
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>{run.branch}</span>
                    <span>·</span>
                    <GitCommit className="h-3.5 w-3.5" />
                    <span className="font-mono">{shortSha(run.commitSha)}</span>
                  </div>
                  <CardTitle className="mt-1 text-2xl">{run.commitMessage}</CardTitle>
                  <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <img src={run.authorAvatarUrl} alt={run.author} className="h-5 w-5 rounded-full border border-border" />
                      {run.author}
                    </div>
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatDuration(run.durationMs)}</span>
                    <span>·</span>
                    <span>{timeAgo(run.startedAt)}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusPill status={run.status} />
                  {run.status === 'failed' && !diagnosis && (
                    <Button onClick={runDiagnosis} disabled={diagnosing} size="sm">
                      {diagnosing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      Diagnose now
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="logs"><FileText className="h-3.5 w-3.5 mr-1" /> Logs</TabsTrigger>
              <TabsTrigger value="diagnosis"><Bot className="h-3.5 w-3.5 mr-1" /> Diagnosis</TabsTrigger>
              <TabsTrigger value="fix"><Wrench className="h-3.5 w-3.5 mr-1" /> Fix PR</TabsTrigger>
              <TabsTrigger value="similar"><History className="h-3.5 w-3.5 mr-1" /> Similar</TabsTrigger>
            </TabsList>

            <TabsContent value="logs">
              <LogViewer logs={run.logs || ''} highlights={diagnosis?.logHighlights ?? []} />
            </TabsContent>

            <TabsContent value="diagnosis">
              {diagnosis ? <DiagnosisView diagnosis={diagnosis} /> : (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    {run.status === 'failed'
                      ? 'No diagnosis yet — click "Diagnose now" above.'
                      : 'This run passed. No diagnosis needed.'}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="fix">
              {diagnosis ? (
                <FixPrPanel diagnosisId={diagnosis.id} fix={fix} />
              ) : (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    Run a diagnosis first.
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="similar">
              <SimilarView similar={similar} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <SlackPanel />
      <SlackPanelCollapsed />
    </div>
  );
}

function DiagnosisView({ diagnosis }: { diagnosis: any }) {
  const pct = Math.round((diagnosis.confidence ?? 0) * 100);
  return (
    <div className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CategoryBadge category={diagnosis.category} />
              <span className="text-xs text-muted-foreground">diagnosed {timeAgo(diagnosis.createdAt)}</span>
            </div>
            <CardTitle className="mt-2">{diagnosis.summary}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Confidence</span>
                  <span className="font-mono">{pct}%</span>
                </div>
                <Progress value={pct} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reasoning Trace</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {(diagnosis.reasoningTrace ?? []).map((step: string, i: number) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex gap-3"
                >
                  <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-mono text-emerald-300">
                    {i + 1}
                  </div>
                  <div className="text-sm text-foreground/90 leading-relaxed">{step}</div>
                </motion.li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Log Highlights</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(diagnosis.logHighlights ?? []).map((h: any, i: number) => (
                <li key={i} className="rounded-md border border-rose-500/30 bg-rose-500/5 p-3 text-xs font-mono">
                  <div className="text-muted-foreground mb-1">Line {h.line}</div>
                  <div className="text-rose-200 break-all">{h.text}</div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SimilarView({ similar }: { similar: any[] }) {
  if (!similar || similar.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No similar past failures — this looks like a new pattern.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Seen this before?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {similar.map((s) => (
          <Link
            key={s.id}
            href={`/runs/${s.runId}`}
            className="flex items-center gap-4 rounded-lg border border-border bg-background/40 p-3 hover:bg-secondary/40 transition"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CategoryBadge category={s.category} />
                <span className="text-xs text-muted-foreground">{s.repoName} · {s.branch}</span>
              </div>
              <div className="mt-1 text-sm truncate">{s.summary}</div>
              <div className="text-xs text-muted-foreground">{timeAgo(s.createdAt)}</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold">{Math.round(s.similarity * 100)}%</div>
              <div className="text-[10px] text-muted-foreground">similarity</div>
            </div>
            <StatusPill status={s.runStatus} />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
