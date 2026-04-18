import { AppShell } from '@/components/app-shell';
import { SlackPanelProvider } from '@/components/slack-panel-context';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SlackPanelProvider>
      <AppShell>{children}</AppShell>
    </SlackPanelProvider>
  );
}
