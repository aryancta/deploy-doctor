import { Badge } from '@/components/ui/badge';

const LABELS: Record<string, { label: string; variant: 'success' | 'danger' | 'warning' | 'info' | 'default' }> = {
  flaky_test: { label: 'Flaky test', variant: 'warning' },
  dependency: { label: 'Dependency', variant: 'info' },
  config_yaml: { label: 'Config / YAML', variant: 'info' },
  infra_timeout: { label: 'Infra / Timeout', variant: 'danger' },
  lint_type: { label: 'Lint / Type', variant: 'default' },
  build_error: { label: 'Build error', variant: 'danger' },
};

export function CategoryBadge({ category }: { category: string }) {
  const m = LABELS[category] ?? { label: category, variant: 'default' as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
