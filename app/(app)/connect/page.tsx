'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Copy, RefreshCcw, Link2, CheckCircle2, Clock, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useEvents } from '@/lib/use-events';
import { timeAgo } from '@/lib/utils';
import { SlackPanel, SlackPanelCollapsed } from '@/components/slack-panel';

export default function ConnectPage() {
  const [settings, setSettings] = useState<any>(null);
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const fetchS = useCallback(async () => {
    const r = await fetch('/api/settings');
    setSettings(await r.json());
  }, []);
  useEffect(() => {
    setOrigin(window.location.origin);
    fetchS();
  }, [fetchS]);
  useEvents((t) => { if (t === 'run.created') fetchS(); });

  async function regenerate() {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ regenerateSecret: true }),
    });
    fetchS();
  }

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  }

  const url = settings ? `${origin}/api/webhooks/github` : '';
  const curl = settings
    ? `curl -X POST ${url} \\\n  -H "Content-Type: application/json" \\\n  -H "X-Hub-Signature-256: sha256=<compute-hmac>" \\\n  -d '{"workflow_run":{"conclusion":"failure","head_branch":"main","head_sha":"abc123","display_title":"ci: build"}, "repository":{"full_name":"acme/my-service"}}'`
    : '';

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-3xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Connect a real repo</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Point your GitHub Actions <span className="font-mono">workflow_run</span> webhook at Deploy Doctor
              and we'll diagnose every red build automatically.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Link2 className="h-4 w-4" /> Webhook URL</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input readOnly value={url} className="font-mono text-xs" />
                <Button variant="outline" size="sm" onClick={() => copy(url, 'url')}>
                  {copied === 'url' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                In GitHub → Settings → Webhooks, choose content type <span className="font-mono">application/json</span>,
                subscribe to <span className="font-mono">Workflow runs</span>.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Shared secret</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input readOnly value={settings?.webhookSecret ?? ''} className="font-mono text-xs" />
                <Button variant="outline" size="sm" onClick={() => settings && copy(settings.webhookSecret, 'secret')}>
                  {copied === 'secret' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy
                </Button>
                <Button variant="secondary" size="sm" onClick={regenerate}>
                  <RefreshCcw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Used for <span className="font-mono">X-Hub-Signature-256</span> HMAC verification.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test with cURL</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <pre className="rounded-md border border-border bg-black/40 p-4 text-xs font-mono overflow-auto whitespace-pre-wrap break-all">
                {curl}
              </pre>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Last event received:{' '}
                {settings?.lastWebhookAt ? (
                  <span className="text-emerald-300">{timeAgo(settings.lastWebhookAt)}</span>
                ) : (
                  <span>never</span>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4 text-emerald-300" /> Don't have a repo handy?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Jump straight into demo mode and use the <span className="font-mono">Inject Failure</span> button to
                simulate a real pipeline failure.
              </p>
              <Button asChild>
                <Link href="/dashboard">Try Demo Mode</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      <SlackPanel />
      <SlackPanelCollapsed />
    </div>
  );
}
