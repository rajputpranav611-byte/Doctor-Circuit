import React from 'react';
import { Check } from 'lucide-react';
import { Progress } from '@/src/components/ui/primitives';
import { computeRepairProgress } from '@/src/utils/diagnostics';
import { cn } from '@/src/lib/utils';
import type { RepairStep } from '@/src/types/circuit';

export interface RepairProgressProps {
  steps: RepairStep[];
  currentIndex: number;
  onSelectStep: (index: number) => void;
}

export function RepairProgress({ steps, currentIndex, onSelectStep }: RepairProgressProps) {
  const summary = computeRepairProgress(steps);

  return (
    <div className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-4 sm:px-5 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-semibold text-[var(--dc-coral)] tabular-nums">
            Step {Math.min(currentIndex + 1, steps.length)} of {steps.length}
          </p>
          <p className="text-xs text-[var(--dc-plum)] tabular-nums">
            {summary.completedCount} of {summary.totalCount} steps confirmed by you
          </p>
        </div>
        <span className="font-mono text-sm font-bold text-[var(--dc-ink)] tabular-nums">
          {summary.percent}%
        </span>
      </div>

      <Progress value={summary.percent} aria-label="Repair completion progress" />

      {/* Horizontal step timeline */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs transition-colors',
                  isCurrent
                    ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/60 font-semibold text-[var(--dc-ink)]'
                    : step.completed
                      ? 'border-[var(--dc-verified-border)] bg-[var(--dc-verified-bg)]/70 text-[var(--dc-verified)]'
                      : 'border-[var(--dc-border)] bg-[var(--dc-surface)] text-[var(--dc-plum)] hover:border-[var(--dc-coral)]/40',
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold',
                    step.completed
                      ? 'bg-[var(--dc-verified)] text-white'
                      : isCurrent
                        ? 'bg-[var(--dc-coral)] text-white'
                        : 'bg-[var(--dc-ivory-subtle)] text-[var(--dc-plum)]',
                  )}
                >
                  {step.completed ? <Check className="h-3 w-3" /> : step.stepNumber}
                </span>
                <span className="truncate">{step.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
