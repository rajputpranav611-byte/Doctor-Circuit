import React from 'react';
import { ArrowUpRight, Code2 } from 'lucide-react';
import { EvidenceBadge } from './EvidenceBadge';
import { cn } from '@/src/lib/utils';
import type { DiagnosticFinding } from '@/src/types/circuit';

const SEVERITY_LABEL: Record<DiagnosticFinding['severity'], string> = {
  high: 'High priority',
  medium: 'Check recommended',
  info: 'Reference check',
};

export interface FindingCardProps {
  finding: DiagnosticFinding;
  selected: boolean;
  onSelect: () => void;
  onJumpToCode?: (line: number) => void;
}

export function FindingCard({
  finding,
  selected,
  onSelect,
  onJumpToCode,
}: FindingCardProps) {
  return (
    <div
      className={cn(
        'rounded-3xl border transition-all',
        selected
          ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/45 shadow-xs'
          : 'border-[var(--dc-border)] bg-[var(--dc-surface)] hover:border-[var(--dc-coral)]/50',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="w-full p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={cn(
                'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums',
                selected
                  ? 'bg-[var(--dc-coral)] text-white'
                  : 'bg-[var(--dc-ink)] text-[var(--dc-ivory)]',
              )}
            >
              {finding.number}
            </span>
            <div className="min-w-0 space-y-1">
              <h3 className="font-display text-sm sm:text-base font-bold text-[var(--dc-ink)] leading-snug">
                {finding.title}
              </h3>
              <p className="text-xs text-[var(--dc-plum)]">
                {SEVERITY_LABEL[finding.severity]} · {finding.evidenceSource}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <EvidenceBadge status={finding.evidenceStatus} />
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--dc-ink)]/90">
          {finding.explanation}
        </p>

        <div className="mt-3.5 rounded-2xl bg-[var(--dc-ivory-subtle)] px-3.5 py-2.5 border border-[var(--dc-border)]/70">
          <p className="text-xs font-semibold text-[var(--dc-ink)]">Suggested next action</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--dc-plum)]">
            {finding.suggestedNextAction}
          </p>
        </div>
      </button>

      {finding.firmwareLine && onJumpToCode && (
        <div className="px-5 pb-4 -mt-1 flex justify-end">
          <button
            type="button"
            onClick={() => onJumpToCode(finding.firmwareLine!)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dc-coral)] hover:underline"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Inspect firmware line {finding.firmwareLine}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
