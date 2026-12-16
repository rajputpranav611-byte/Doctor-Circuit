import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, FileText, ArrowUpRight, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/layout/AppShell';
import { Input } from '@/src/components/ui/input';
import { Button } from '@/src/components/ui/button';
import { EmptyState } from '@/src/components/shared/FeedbackStates';
import { useApp } from '@/src/context/AppContext';
import { SUPPORTED_HARDWARE } from '@/src/data/mockDiagnosticService';
import {
  filterSessions,
  formatShortDate,
  SESSION_STATUS_LABELS,
} from '@/src/utils/diagnostics';
import type { SessionStatus } from '@/src/types/circuit';

const STATUS_FILTERS: Array<{ value: SessionStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'needs_review', label: 'Needs review' },
  { value: 'in_repair', label: 'In repair' },
  { value: 'visually_corrected', label: 'Visually corrected' },
  { value: 'measurement_confirmed', label: 'Confirmed' },
];

export function HistoryPage() {
  const navigate = useNavigate();
  const { sessions, deleteSession } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SessionStatus | 'all'>('all');

  const filtered = useMemo(
    () => filterSessions(sessions, query, statusFilter),
    [sessions, query, statusFilter],
  );

  return (
    <AppShell title="Session history">
      <div className="space-y-6">
        {/* Search & Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dc-plum)]"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by circuit, symptom, or hardware..."
              aria-label="Search diagnostic sessions"
              className="pl-10 rounded-full"
            />
          </div>

          <div
            role="group"
            aria-label="Filter sessions by status"
            className="flex flex-wrap items-center gap-1 rounded-2xl bg-[var(--muted)] p-1"
          >
            {STATUS_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                aria-pressed={statusFilter === opt.value}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === opt.value
                    ? 'bg-[var(--dc-surface)] text-[var(--dc-ink)] shadow-xs'
                    : 'text-[var(--dc-plum)] hover:text-[var(--dc-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sessions List */}
        {filtered.length === 0 ? (
          <EmptyState
            pose="thinking"
            title={sessions.length === 0 ? 'No diagnostic history yet' : 'No matching sessions'}
            description={
              sessions.length === 0
                ? 'Start a new circuit diagnosis to save photos, findings, and repair records here.'
                : 'Try adjusting your search query or switching the status filter.'
            }
            actionLabel={sessions.length === 0 ? 'Start new diagnosis' : 'Reset filters'}
            onAction={() => {
              if (sessions.length === 0) {
                navigate('/workspace/new');
              } else {
                setQuery('');
                setStatusFilter('all');
              }
            }}
          />
        ) : (
          <div className="grid gap-4">
            {filtered.map((session) => {
              const hardwareList = session.hardwareIds
                .map((id) => SUPPORTED_HARDWARE.find((h) => h.id === id)?.name ?? id)
                .join(' · ');

              return (
                <article
                  key={session.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-4 sm:p-5 transition-colors hover:border-[var(--dc-coral)]/50"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    <Link
                      to={`/workspace/${session.id}`}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-bench-bg)]"
                    >
                      <img
                        src={session.circuitImageUrl}
                        alt={session.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        to={`/workspace/${session.id}`}
                        className="font-display text-base font-bold text-[var(--dc-ink)] hover:text-[var(--dc-coral)] transition-colors block truncate"
                      >
                        {session.title}
                      </Link>
                      <p className="text-xs text-[var(--dc-plum)] truncate">{hardwareList}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--dc-plum)] tabular-nums">
                        <span>{formatShortDate(session.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--dc-ink)]">
                          {SESSION_STATUS_LABELS[session.status]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.findings.length} findings</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/report/${session.id}`}>
                        <FileText className="h-3.5 w-3.5" />
                        <span>Open report</span>
                      </Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link to={`/workspace/${session.id}`}>
                        <span>Workspace</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${session.title}`}
                      onClick={() => {
                        deleteSession(session.id);
                        toast.success('Session removed from history');
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--dc-plum)] hover:text-[var(--dc-fault)]" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
