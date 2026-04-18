'use client';

export function LogViewer({ logs, highlights }: { logs: string; highlights?: { line: number; text: string }[] }) {
  const lines = logs.split('\n');
  const hiSet = new Set<number>();
  if (highlights) {
    for (const h of highlights) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i]!.includes(h.text.trim())) hiSet.add(i + 1);
      }
    }
  }
  return (
    <div className="rounded-lg border border-border bg-black/40 overflow-hidden">
      <div className="flex items-center justify-between px-4 h-9 border-b border-border text-xs text-muted-foreground">
        <span>workflow_run.log</span>
        <span>{lines.length} lines</span>
      </div>
      <pre className="text-[12px] leading-5 font-mono overflow-auto max-h-[520px] scrollbar-thin">
        {lines.map((ln, idx) => {
          const n = idx + 1;
          const hi = hiSet.has(n);
          return (
            <div
              key={n}
              data-highlight={hi}
              className="log-line flex gap-3 px-4 whitespace-pre-wrap break-all"
            >
              <span className="inline-block w-10 flex-shrink-0 text-right text-muted-foreground select-none">
                {n}
              </span>
              <span className={hi ? 'text-rose-200' : 'text-slate-200'}>{ln || ' '}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
