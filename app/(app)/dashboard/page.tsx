'use client';

import { useState } from 'react';
import { RepoSidebar } from '@/components/repo-sidebar';
import { RunFeed } from '@/components/run-feed';
import { KpiStrip } from '@/components/kpi-strip';
import { SlackPanel, SlackPanelCollapsed } from '@/components/slack-panel';

export default function DashboardPage() {
  const [repoId, setRepoId] = useState<string | null>(null);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] w-full">
      <RepoSidebar selected={repoId} onSelect={setRepoId} />
      <div className="flex-1 flex flex-col min-w-0">
        <RunFeed repoId={repoId} />
        <KpiStrip />
      </div>
      <SlackPanel />
      <SlackPanelCollapsed />
    </div>
  );
}
