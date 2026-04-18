'use client';

import { useEffect, useState } from 'react';
import { Zap, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';

const SCENARIOS = [
  { key: 'flaky_jest', label: 'Flaky Jest test', hint: 'timeout / retry' },
  { key: 'npm_peer_dep', label: 'NPM peer dep conflict', hint: 'ERESOLVE' },
  { key: 'invalid_yaml', label: 'Invalid workflow YAML', hint: 'indent error' },
  { key: 'docker_oom', label: 'Docker build OOM', hint: 'exit 137' },
  { key: 'eslint_error', label: 'ESLint error', hint: '3 lint failures' },
  { key: 'typescript_error', label: 'TypeScript type error', hint: 'tsc exit 2' },
  { key: 'python_import', label: 'Python ImportError', hint: 'ModuleNotFoundError' },
];

export function InjectFailureButton({ repoId }: { repoId?: string }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  async function inject(scenarioKey: string) {
    setLoading(scenarioKey);
    try {
      const res = await fetch('/api/runs/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoId, scenarioKey }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(`Injected: ${SCENARIOS.find((s) => s.key === scenarioKey)?.label}`);
      } else {
        setToast('Failed to inject');
      }
    } catch {
      setToast('Network error');
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="gap-1.5" aria-label="Inject Failure">
            <Zap className="h-3.5 w-3.5" />
            Inject Failure
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Simulate a real failure</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {SCENARIOS.map((s) => (
            <DropdownMenuItem
              key={s.key}
              onSelect={() => inject(s.key)}
              disabled={loading === s.key}
              className="flex items-center justify-between"
            >
              <span>{s.label}</span>
              <span className="text-[10px] font-mono text-muted-foreground ml-3">{s.hint}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in rounded-lg border border-emerald-500/30 bg-card px-4 py-3 shadow-2xl">
          <div className="flex items-center gap-2 text-sm">
            <Zap className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Watch the feed — diagnosis coming in ~3s.</div>
        </div>
      )}
    </>
  );
}
