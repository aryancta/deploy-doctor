'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitPullRequest, PlayCircle, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DiffViewer } from '@/components/diff-viewer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusPill } from '@/components/run-status';

type Fix = {
  id: string;
  patch: string;
  prTitle: string;
  prBody: string;
  prUrl: string | null;
  prNumber: number | null;
  status: 'proposed' | 'opened' | 'merged' | 'auto_merged';
};

export function FixPrPanel({ diagnosisId, fix }: { diagnosisId: string; fix: Fix | null }) {
  const [currentFix, setCurrentFix] = useState<Fix | null>(fix);
  const [busy, setBusy] = useState<'gen' | 'pr' | 'rerun' | null>(null);
  const [rerunResult, setRerunResult] = useState<{ durationMs: number } | null>(null);
  const [rerunAnim, setRerunAnim] = useState<'idle' | 'running' | 'done'>('idle');

  async function generateFix() {
    setBusy('gen');
    const r = await fetch('/api/fixes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ diagnosisId }),
    });
    const data = await r.json();
    setCurrentFix({
      id: data.fixId,
      patch: data.patch,
      prTitle: data.prTitle,
      prBody: data.prBody,
      prUrl: null,
      prNumber: null,
      status: 'proposed',
    });
    setBusy(null);
  }

  async function openPr() {
    if (!currentFix) return;
    setBusy('pr');
    const r = await fetch(`/api/fixes/${currentFix.id}/open-pr`, { method: 'POST' });
    const data = await r.json();
    setCurrentFix({ ...currentFix, prUrl: data.prUrl, prNumber: data.prNumber, status: data.status });
    setBusy(null);
  }

  async function rerun() {
    if (!currentFix) return;
    setBusy('rerun');
    setRerunAnim('running');
    const r = await fetch(`/api/fixes/${currentFix.id}/rerun`, { method: 'POST' });
    const data = await r.json();
    await new Promise((res) => setTimeout(res, 1400));
    setRerunResult({ durationMs: data.durationMs });
    setRerunAnim('done');
    setBusy(null);
  }

  if (!currentFix) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Generate Fix PR</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            No fix has been generated yet. Click below to have Deploy Doctor synthesize a unified-diff patch.
          </p>
          <Button onClick={generateFix} disabled={busy === 'gen'}>
            {busy === 'gen' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Fix
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="truncate">{currentFix.prTitle}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{currentFix.prBody}</p>
            </div>
            <div className="flex items-center gap-2">
              {currentFix.status === 'proposed' ? (
                <StatusPill status="fix_proposed" />
              ) : (
                <StatusPill status="fixed" />
              )}
              {currentFix.prNumber && (
                <span className="text-xs text-muted-foreground font-mono">#{currentFix.prNumber}</span>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <DiffViewer patch={currentFix.patch} />
          <div className="flex flex-wrap gap-2">
            {currentFix.status === 'proposed' ? (
              <Button onClick={openPr} disabled={busy === 'pr'}>
                {busy === 'pr' ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitPullRequest className="h-4 w-4" />}
                Open Fix PR
              </Button>
            ) : (
              <Button variant="outline" asChild>
                <a href={currentFix.prUrl ?? '#'} target="_blank" rel="noreferrer">
                  <GitPullRequest className="h-4 w-4" /> View PR #{currentFix.prNumber}
                </a>
              </Button>
            )}
            <Button variant="secondary" onClick={rerun} disabled={busy === 'rerun'}>
              {busy === 'rerun' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
              Simulate Re-run
            </Button>
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {rerunAnim !== 'idle' && (
          <motion.div
            key="rerun"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent p-5"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                {rerunAnim === 'running' ? (
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-300" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                )}
              </div>
              <div className="flex-1">
                <div className="font-semibold">
                  {rerunAnim === 'running' ? 'Replaying the pipeline with the fix applied…' : 'Pipeline went green!'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {rerunAnim === 'running'
                    ? 'Running jobs · checkout · install · test · build'
                    : rerunResult
                    ? `All checks passed in ${(rerunResult.durationMs / 1000).toFixed(1)}s.`
                    : ''}
                </div>
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                initial={{ width: '4%' }}
                animate={{ width: rerunAnim === 'done' ? '100%' : '80%' }}
                transition={{ duration: rerunAnim === 'done' ? 0.6 : 1.2, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
