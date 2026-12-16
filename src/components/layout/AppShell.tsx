import React, { useState } from 'react';
import { AppSidebar } from './AppSidebar';
import { MobileBottomNavigation } from './MobileBottomNavigation';
import { TopBar } from './TopBar';
import { cn } from '@/src/lib/utils';

interface AppShellProps {
  title: string;
  backTo?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
  fullWidth?: boolean;
  hideMobileNav?: boolean;
}

export function AppShell({
  title,
  backTo,
  rightAction,
  children,
  fullWidth = false,
  hideMobileNav = false,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[var(--background)] text-[var(--foreground)]">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar title={title} backTo={backTo} rightAction={rightAction} />
        <main
          className={cn(
            'flex-1 px-4 py-6 sm:px-6 lg:px-8',
            !hideMobileNav ? 'pb-24 md:pb-10' : 'pb-10',
            !fullWidth && 'mx-auto w-full max-w-6xl',
          )}
        >
          {children}
        </main>
      </div>

      {!hideMobileNav && <MobileBottomNavigation />}
    </div>
  );
}
