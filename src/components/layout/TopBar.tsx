import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';

export interface TopBarProps {
  title: string;
  backTo?: string;
  rightAction?: React.ReactNode;
}

export function TopBar({ title, backTo, rightAction }: TopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isNewWorkspace = location.pathname === '/workspace/new';

  return (
    <header className="no-print sticky top-0 z-30 flex h-14 md:h-16 items-center justify-between gap-4 border-b border-[var(--dc-border)] bg-[var(--background)]/92 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        {backTo ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => navigate(backTo)}
            aria-label="Go back"
            className="shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        ) : (
          <Link to="/" className="md:hidden shrink-0" aria-label="Doctor Circuit Home">
            <MascotAvatar pose="idle" size="xs" className="rounded-xl border-0" />
          </Link>
        )}
        <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--dc-ink)] truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {rightAction ??
          (!isNewWorkspace && (
            <Button size="sm" asChild>
              <Link to="/workspace/new">
                <Plus className="h-4 w-4" />
                <span>New diagnosis</span>
              </Link>
            </Button>
          ))}
      </div>
    </header>
  );
}
