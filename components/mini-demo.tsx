'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, GitPullRequest, Sparkles } from 'lucide-react';

const STEPS = [
  { label: 'Build failing', status: 'failed', tone: 'red' as const, detail: 'Jest: retries webhook until success ✕' },
  { label: 'Deploy Doctor diagnosing', status: 'diagnosing', tone: 'amber' as const, detail: 'Flaky timing failure detected — 92% confident' },
  { label: 'Fix PR opened', status: 'fix', tone: 'sky' as const, detail: 'PR #2041 — bump timeout + retry wrapper' },
  { label: 'Re-run green', status: 'green', tone: 'emerald' as const, detail: 'All 43 tests passed in 14.2s' },
];

export function MiniDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2400);
    return () => clearInterval(t);
  }, []);
  const current = STEPS[step]!;

  const icon =
    current.tone === 'red' ? <XCircle className="h-5 w-5 text-rose-400" /> :
    current.tone === 'emerald' ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> :
    current.tone === 'sky' ? <GitPullRequest className="h-5 w-5 text-sky-400" /> :
    <Sparkles className="h-5 w-5 text-amber-400" />;

  const borderClass =
    current.tone === 'red' ? 'border-rose-500/40' :
    current.tone === 'emerald' ? 'border-emerald-500/40' :
    current.tone === 'sky' ? 'border-sky-500/40' :
    'border-amber-500/40';

  return (
    <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card/80 backdrop-blur p-5 shadow-2xl shadow-emerald-500/10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
        </div>
        <span className="text-xs text-muted-foreground font-mono">acme/checkout-service · main</span>
      </div>

      <div className="space-y-2">
        {STEPS.map((s, i) => {
          const active = i === step;
          const passed = i < step;
          return (
            <motion.div
              key={s.label}
              initial={false}
              animate={{
                opacity: active || passed ? 1 : 0.4,
                scale: active ? 1 : 0.98,
              }}
              className={`flex items-center gap-3 rounded-lg border p-3 ${active ? borderClass + ' bg-secondary/40' : 'border-border/50 bg-transparent'}`}
            >
              <div className="flex-shrink-0">
                {active ? icon :
                  passed ? <CheckCircle2 className="h-5 w-5 text-emerald-400/70" /> :
                  <div className="h-5 w-5 rounded-full border border-border" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{s.label}</div>
                <AnimatePresence mode="wait">
                  {active && (
                    <motion.div
                      key={s.detail}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-muted-foreground font-mono truncate"
                    >
                      {s.detail}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>red → green in 4.2s</span>
        <span className="text-emerald-400">live simulation</span>
      </div>
    </div>
  );
}
