import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutGrid, ScanLine, History, Settings } from 'lucide-react';
import { cn } from '@/src/lib/utils';

const MOBILE_TABS = [
  { label: 'Home', to: '/', icon: LayoutGrid, exact: true },
  { label: 'Diagnose', to: '/workspace/new', icon: ScanLine, exact: false },
  { label: 'History', to: '/history', icon: History, exact: false },
  { label: 'Settings', to: '/settings', icon: Settings, exact: false },
];

export function MobileBottomNavigation() {
  const location = useLocation();

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed bottom-3 left-4 right-4 z-40 md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-center rounded-full border border-[var(--dc-border)] bg-[var(--dc-surface)]/92 p-1.5 shadow-lg backdrop-blur-md">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.exact
            ? location.pathname === tab.to
            : location.pathname.startsWith(tab.to);

          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.exact}
              className={cn(
                'flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap',
                isActive
                  ? 'bg-[var(--dc-rose-soft)] text-[var(--dc-coral)]'
                  : 'text-[var(--dc-plum)] hover:text-[var(--dc-ink)]',
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
