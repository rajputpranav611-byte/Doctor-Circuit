import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/primitives';
import type { MascotPose } from '@/src/types/circuit';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  pose = 'idle',
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  pose?: MascotPose;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] px-6 py-12 text-center">
      <MascotAvatar pose={pose} size="lg" />
      <h3 className="mt-5 font-display text-lg font-bold text-[var(--dc-ink)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--dc-plum)]">{description}</p>
      {actionLabel && onAction && (
        <Button className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function LoadingState({
  title = 'Inspecting circuit and firmware',
  description = 'Running deterministic Arduino pin checks and preparing annotated findings...',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-4">
        <MascotAvatar pose="thinking" size="md" animate />
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-[var(--dc-ink)]">{title}</h3>
          <p className="text-sm text-[var(--dc-plum)]">{description}</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Something needs your attention',
  description,
  onRetry,
  retryLabel = 'Try again',
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-3xl border border-[var(--dc-fault-border)] bg-[var(--dc-fault-bg)] px-6 py-10 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--dc-fault)]/10 text-[var(--dc-fault)]">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-[var(--dc-ink)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--dc-plum)]">{description}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
