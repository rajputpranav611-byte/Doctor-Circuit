import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, ScanLine, FileText, PlayCircle } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/button';
import { MascotMessage } from '@/src/components/mascot/MascotMessage';
import { HardwareCard } from '@/src/components/workspace/HardwareCard';
import { EmptyState } from '@/src/components/shared/FeedbackStates';
import { useApp } from '@/src/context/AppContext';
import { SUPPORTED_HARDWARE } from '@/src/data/mockDiagnosticService';
import { formatShortDate, SESSION_STATUS_LABELS } from '@/src/utils/diagnostics';

export function DashboardPage() {
  const navigate = useNavigate();
  const { sessions, speakText, stopSpeaking, isSpeaking } = useApp();

  const recentSessions = sessions.slice(0, 4);
  const quickStartDemo = sessions.find((s) => s.id === 'demo-ldr-divider') ?? sessions[0];

  const greetingNote =
    'Show me your breadboard, paste your Arduino sketch, and tell me what looks off. We will trace each signal together without guessing.';

  return (
    <AppShell title="Dashboard">
      <div className="space-y-10">
        {/* Hero Greeting + Primary Action */}
        <section className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--dc-coral)]">
                Doctor Circuit Workbench
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--dc-ink)] leading-[1.12]">
                What are we debugging today?
              </h2>
              <MascotMessage
                pose="speaking"
                message={greetingNote}
                compact
                isSpeaking={isSpeaking}
                onSpeak={() => (isSpeaking ? stopSpeaking() : speakText(greetingNote))}
                className="mt-4"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/workspace/new')}>
                <ScanLine className="h-4 w-4" />
                <span>Start new diagnosis</span>
              </Button>
              {quickStartDemo && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate(`/workspace/${quickStartDemo.id}`)}
                >
                  <PlayCircle className="h-4 w-4 text-[var(--dc-coral)]" />
                  <span>Open example circuit</span>
                </Button>
              )}
            </div>
          </div>

          {/* Quick-start example circuit */}
          {quickStartDemo && (
            <div className="lg:col-span-5 flex flex-col overflow-hidden rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)]">
              <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[var(--dc-bench-bg)]">
                <img
                  src={quickStartDemo.circuitImageUrl}
                  alt={`Example circuit: ${quickStartDemo.title}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1519]/85 via-[#1B1519]/35 to-transparent p-4 pt-10">
                  <p className="text-xs font-medium text-white/85">Quick-start example</p>
                  <h3 className="font-display text-base font-bold text-white">
                    {quickStartDemo.title}
                  </h3>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <p className="text-sm leading-relaxed text-[var(--dc-plum)] line-clamp-3">
                  {quickStartDemo.symptomDescription}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[var(--dc-plum)] tabular-nums">
                    {quickStartDemo.findings.length} annotated findings · Demo data
                  </span>
                  <Link
                    to={`/workspace/${quickStartDemo.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--dc-coral)] hover:underline whitespace-nowrap"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Recent diagnostic sessions */}
        <section aria-labelledby="recent-sessions-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="recent-sessions-heading"
              className="font-display text-xl font-bold tracking-tight text-[var(--dc-ink)]"
            >
              Recent diagnostic sessions
            </h2>
            <Link
              to="/history"
              className="text-sm font-semibold text-[var(--dc-coral)] hover:underline whitespace-nowrap"
            >
              See all
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <EmptyState
              title="No diagnostic sessions yet"
              description="Capture your first breadboard photo and Arduino sketch to start troubleshooting with Dr. Circuit."
              actionLabel="Start new diagnosis"
              onAction={() => navigate('/workspace/new')}
            />
          ) : (
            <div className="divide-y divide-[var(--dc-border)] overflow-hidden rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)]">
              {recentSessions.map((session) => {
                const hwSummary = session.hardwareIds
                  .slice(0, 3)
                  .map((id) => SUPPORTED_HARDWARE.find((h) => h.id === id)?.name ?? id)
                  .join(', ');
                return (
                  <div
                    key={session.id}
                    className="flex items-center justify-between gap-4 p-4 sm:px-6 transition-colors hover:bg-[var(--dc-rose-soft)]/35"
                  >
                    <Link
                      to={`/workspace/${session.id}`}
                      className="flex min-w-0 flex-1 items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] rounded-2xl"
                    >
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-bench-bg)]">
                        <img
                          src={session.circuitImageUrl}
                          alt={session.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-display text-sm sm:text-base font-bold text-[var(--dc-ink)] truncate">
                          {session.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--dc-plum)] tabular-nums">
                          <span className="truncate max-w-[220px] sm:max-w-none">{hwSummary}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(session.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--dc-ink)]">
                            {SESSION_STATUS_LABELS[session.status]}
                          </span>
                        </div>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                        <Link to={`/report/${session.id}`}>
                          <FileText className="h-3.5 w-3.5" />
                          <span>Report</span>
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        asChild
                        aria-label={`Open ${session.title}`}
                      >
                        <Link to={`/workspace/${session.id}`}>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Supported Hardware */}
        <section
          id="supported-hardware"
          aria-labelledby="supported-hardware-heading"
          className="scroll-mt-20 space-y-4"
        >
          <div className="space-y-1">
            <h2
              id="supported-hardware-heading"
              className="font-display text-xl font-bold tracking-tight text-[var(--dc-ink)]"
            >
              Supported hardware
            </h2>
            <p className="text-sm text-[var(--dc-plum)]">
              Initial prototyping components supported by Doctor Circuit pin checks and wiring guides.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_HARDWARE.map((item) => (
              <HardwareCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
