import React from 'react';
import { Cpu, Grid3X3, Sun, Activity, Cog, Check } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { HardwareId, HardwareItem } from '@/src/types/circuit';

const HARDWARE_ICONS: Record<HardwareId, React.ReactNode> = {
  'arduino-uno': <Cpu className="h-5 w-5" />,
  breadboard: <Grid3X3 className="h-5 w-5" />,
  'ldr-sensor': <Sun className="h-5 w-5" />,
  resistor: <Activity className="h-5 w-5" />,
  'servo-motor': <Cog className="h-5 w-5" />,
};

export interface HardwareCardProps {
  item: HardwareItem;
  selected?: boolean;
  selectable?: boolean;
  onToggle?: (id: HardwareId) => void;
  compact?: boolean;
}

export function HardwareCard({
  item,
  selected = false,
  selectable = false,
  onToggle,
  compact = false,
}: HardwareCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors',
            selected
              ? 'bg-[var(--dc-coral)] text-white'
              : 'bg-[var(--dc-rose-soft)] text-[var(--dc-ink)]',
          )}
        >
          {HARDWARE_ICONS[item.id]}
        </div>
        {selectable && (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full border transition-colors',
              selected
                ? 'border-[var(--dc-coral)] bg-[var(--dc-coral)] text-white'
                : 'border-[var(--dc-border)] bg-[var(--dc-surface)] text-transparent',
            )}
          >
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1 text-left">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm font-bold text-[var(--dc-ink)]">{item.name}</h3>
          <span className="text-xs text-[var(--dc-plum)]">· {item.category}</span>
        </div>
        {!compact && (
          <p className="text-xs leading-relaxed text-[var(--dc-plum)]">{item.summary}</p>
        )}
        <p className="pt-1 font-mono text-[11px] text-[var(--dc-plum)]">
          {item.keyPins.join(' / ')}
        </p>
      </div>
    </>
  );

  if (selectable && onToggle) {
    return (
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        aria-pressed={selected}
        className={cn(
          'flex w-full flex-col rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)]',
          selected
            ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/60'
            : 'border-[var(--dc-border)] bg-[var(--dc-surface)] hover:border-[var(--dc-coral)]/50',
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex flex-col rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-4">
      {content}
    </div>
  );
}
