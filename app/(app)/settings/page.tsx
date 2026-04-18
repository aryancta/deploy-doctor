'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Save, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { SlackPanel, SlackPanelCollapsed } from '@/components/slack-panel';

const CATEGORIES: { key: string; label: string; desc: string }[] = [
  { key: 'flaky_test', label: 'Flaky tests', desc: 'Tests failing due to timing or non-determinism.' },
  { key: 'lint_type', label: 'Lint / type errors', desc: 'ESLint, TypeScript errors that have mechanical fixes.' },
  { key: 'dependency', label: 'Dependency conflicts', desc: 'npm/yarn/pnpm peer dep and lockfile issues.' },
  { key: 'config_yaml', label: 'Config / YAML', desc: 'Workflow YAML typos and indentation errors.' },
  { key: 'infra_timeout', label: 'Infra / timeout', desc: 'OOM, runner timeouts, transient infra.' },
  { key: 'build_error', label: 'Build errors', desc: 'Generic compilation / packaging failures.' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const fetchS = useCallback(async () => {
    const r = await fetch('/api/settings');
    setSettings(await r.json());
  }, []);
  useEffect(() => { fetchS(); }, [fetchS]);

  async function save() {
    setSaving(true);
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        autoMerge: settings.autoMerge,
        confidenceThreshold: settings.confidenceThreshold,
        slackChannel: settings.slackChannel,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function resetDemo() {
    if (!window.confirm('Reset all demo data? This wipes all repos, runs, fixes and notifications and re-seeds from scratch.')) return;
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reset: true }),
    });
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
    fetchS();
  }

  if (!settings) return <div className="p-6">Loading…</div>;

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-3xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <p className="text-sm text-muted-foreground">Tune auto-merge policy, confidence threshold, and Slack routing.</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Auto-merge policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {CATEGORIES.map((c) => (
                <div key={c.key} className="flex items-start justify-between gap-4 rounded-md border border-border/60 bg-background/40 p-3">
                  <div>
                    <div className="font-medium">{c.label}</div>
                    <div className="text-xs text-muted-foreground">{c.desc}</div>
                  </div>
                  <Switch
                    checked={!!settings.autoMerge[c.key]}
                    onCheckedChange={(v) =>
                      setSettings({ ...settings, autoMerge: { ...settings.autoMerge, [c.key]: v } })
                    }
                  />
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Auto-merged fixes are logged with an <span className="font-mono">auto-merged</span> badge and always visible in the feed.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Confidence threshold</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span>Minimum confidence for auto-merge</span>
                <span className="font-mono text-emerald-300">{Math.round(settings.confidenceThreshold * 100)}%</span>
              </div>
              <Slider
                min={50}
                max={99}
                step={1}
                value={[Math.round(settings.confidenceThreshold * 100)]}
                onValueChange={(v) => setSettings({ ...settings, confidenceThreshold: v[0]! / 100 })}
              />
              <p className="text-xs text-muted-foreground">
                Fixes below this threshold always require a human review.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Slack channel mapping</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={settings.slackChannel}
                onChange={(e) => setSettings({ ...settings, slackChannel: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                (Mocked) channel where Deploy Doctor's bot posts diagnoses and fix PRs.
              </p>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <Button onClick={save} disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save settings'}
            </Button>
            {saved && <span className="text-sm text-emerald-300">Saved.</span>}
          </div>

          <Card className="border-rose-500/30 bg-rose-500/5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2 text-rose-300">
                <AlertTriangle className="h-4 w-4" /> Danger zone
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Reset all demo data and re-seed with fresh repos, runs and fixes.
              </p>
              <Button variant="destructive" onClick={resetDemo}>
                <RotateCcw className="h-4 w-4" /> Reset demo data
              </Button>
              {resetDone && <span className="ml-3 text-sm text-emerald-300">Re-seeded.</span>}
            </CardContent>
          </Card>
        </div>
      </div>
      <SlackPanel />
      <SlackPanelCollapsed />
    </div>
  );
}
