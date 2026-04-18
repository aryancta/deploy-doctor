'use client';

import { Bell } from 'lucide-react';
import { useSlackPanel } from '@/components/slack-panel-context';
import { Button } from '@/components/ui/button';

export function NotificationBell() {
  const { unread, toggle } = useSlackPanel();
  return (
    <Button variant="ghost" size="icon" onClick={toggle} className="relative" aria-label="Notifications">
      <Bell className="h-4 w-4" />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-medium text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Button>
  );
}
