import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Loader2, Clock, Wrench, CheckCheck } from 'lucide-react';

export function statusMeta(status: string) {
  switch (status) {
    case 'success':
      return { label: 'success', icon: CheckCircle2, variant: 'success' as const, dot: 'bg-emerald-500' };
    case 'failed':
      return { label: 'failed', icon: XCircle, variant: 'danger' as const, dot: 'bg-rose-500' };
    case 'running':
      return { label: 'running', icon: Loader2, variant: 'info' as const, dot: 'bg-sky-400' };
    case 'queued':
      return { label: 'queued', icon: Clock, variant: 'default' as const, dot: 'bg-slate-400' };
    case 'fix_proposed':
      return { label: 'fix proposed', icon: Wrench, variant: 'warning' as const, dot: 'bg-amber-400' };
    case 'fixed':
      return { label: 'fixed · green', icon: CheckCheck, variant: 'success' as const, dot: 'bg-emerald-400' };
    default:
      return { label: status, icon: Clock, variant: 'default' as const, dot: 'bg-slate-400' };
  }
}

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const m = statusMeta(status);
  const Icon = m.icon;
  return (
    <Badge variant={m.variant} className={cn('gap-1', className)}>
      <Icon className={cn('h-3 w-3', status === 'running' && 'animate-spin')} />
      {m.label}
    </Badge>
  );
}
