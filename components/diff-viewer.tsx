'use client';

export function DiffViewer({ patch }: { patch: string }) {
  const lines = patch.split('\n');
  return (
    <div className="rounded-lg border border-border bg-black/40 overflow-hidden">
      <div className="flex items-center justify-between px-4 h-9 border-b border-border text-xs text-muted-foreground">
        <span>Proposed patch</span>
        <span>unified diff</span>
      </div>
      <pre className="text-[12px] leading-5 font-mono overflow-auto max-h-[520px] scrollbar-thin">
        {lines.map((ln, i) => {
          let cls = 'text-slate-300';
          if (ln.startsWith('+') && !ln.startsWith('+++')) cls = 'diff-line-add text-emerald-300';
          else if (ln.startsWith('-') && !ln.startsWith('---')) cls = 'diff-line-del text-rose-300';
          else if (ln.startsWith('@@')) cls = 'diff-line-hunk';
          else if (ln.startsWith('diff ') || ln.startsWith('+++') || ln.startsWith('---')) cls = 'text-muted-foreground';
          return (
            <div key={i} className={`px-4 whitespace-pre-wrap break-all ${cls}`}>
              {ln || ' '}
            </div>
          );
        })}
      </pre>
    </div>
  );
}
