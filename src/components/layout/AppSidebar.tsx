import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  ScanLine,
  History,
  Cpu,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
} from 'lucide-react';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutGrid, exact: true },
  { label: 'New diagnosis', to: '/workspace/new', icon: ScanLine, exact: false },
  { label: 'Session history', to: '/history', icon: History, exact: false },
  { label: 'Supported hardware', to: '/#supported-hardware', icon: Cpu, exact: false },
  { label: 'Settings', to: '/settings', icon: Settings, exact: false },
];

export function AppSidebar({ collapsed, onToggleCollapse }: AppSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleHardwareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/#supported-hardware');
      setTimeout(() => {
        document.getElementById('supported-hardware')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('supported-hardware')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'no-print hidden md:flex flex-col shrink-0 border-r border-[var(--dc-border)] bg-[var(--dc-surface)] transition-[width] duration-200 sticky top-0 h-screen',
        collapsed ? 'w-[80px]' : 'w-[260px]',
      )}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--dc-border)]">
        <NavLink
          to="/"
          className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] rounded-xl"
        >
          <MascotAvatar pose="idle" size="xs" className="rounded-xl border-0 shadow-xs" />
          {!collapsed && (
            <span className="font-display text-base font-extrabold tracking-tight text-[var(--dc-ink)] whitespace-nowrap truncate">
              Doctor Circuit
            </span>
          )}
        </NavLink>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isHardwareLink = item.to === '/#supported-hardware';
          const isActive = isHardwareLink
            ? location.pathname === '/' && location.hash === '#supported-hardware'
            : item.exact
              ? location.pathname === item.to && location.hash !== '#supported-hardware'
              : location.pathname.startsWith(item.to);

          if (isHardwareLink) {
            return (
              <a
                key={item.to}
                href={item.to}
                onClick={handleHardwareClick}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                  collapsed && 'justify-center px-0',
                  isActive
                    ? 'bg-[var(--dc-rose-soft)] text-[var(--dc-ink)] font-semibold'
                    : 'text-[var(--dc-plum)] hover:bg-[var(--dc-rose-soft)]/60 hover:text-[var(--dc-ink)]',
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', isActive && 'text-[var(--dc-coral)]')} />
                {!collapsed && <span>{item.label}</span>}
              </a>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                collapsed && 'justify-center px-0',
                isActive
                  ? 'bg-[var(--dc-rose-soft)] text-[var(--dc-ink)] font-semibold'
                  : 'text-[var(--dc-plum)] hover:bg-[var(--dc-rose-soft)]/60 hover:text-[var(--dc-ink)]',
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', isActive && 'text-[var(--dc-coral)]')} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Dr. Circuit Assistant Identity Card */}
      <div className="p-3 border-t border-[var(--dc-border)]">
        {!collapsed ? (
          <div className="rounded-2xl bg-[var(--dc-rose-soft)]/70 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <MascotAvatar pose="speaking" size="xs" />
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-[var(--dc-ink)] truncate">
                  Dr. Circuit
                </p>
                <p className="text-[11px] text-[var(--dc-plum)] truncate">
                  Bench co-pilot · Demo mode
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[var(--dc-border)] bg-[var(--dc-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--dc-ink)] transition-colors hover:border-[var(--dc-coral)]/50"
            >
              <Compass className="h-3.5 w-3.5 text-[var(--dc-coral)]" />
              <span>View intro guide</span>
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              aria-label="Open Dr. Circuit intro guide"
              className="rounded-2xl p-1 hover:bg-[var(--dc-rose-soft)] transition-colors"
            >
              <MascotAvatar pose="speaking" size="xs" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
