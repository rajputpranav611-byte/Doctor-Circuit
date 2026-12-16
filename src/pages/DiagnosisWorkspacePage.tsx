import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MessageSquare,
  FileText,
  Wrench,
  SearchCheck,
  Camera,
  Code2,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/src/components/ui/tabs';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/src/components/ui/sheet';
import { Alert } from '@/src/components/ui/primitives';
import { CircuitImageViewer } from '@/src/components/workspace/CircuitImageViewer';
import { FindingCard } from '@/src/components/workspace/FindingCard';
import { FirmwareEditor } from '@/src/components/workspace/FirmwareEditor';
import { AssistantChat } from '@/src/components/assistant/AssistantChat';
import { RepairProgress } from '@/src/components/repair/RepairProgress';
import { RepairStepCard } from '@/src/components/repair/RepairStepCard';
import { BeforeAfterComparison } from '@/src/components/repair/BeforeAfterComparison';
import { EmptyState } from '@/src/components/shared/FeedbackStates';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { useApp } from '@/src/context/AppContext';
import { computeRepairProgress } from '@/src/utils/diagnostics';

export function DiagnosisWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getSessionById,
    updateSessionFirmware,
    confirmStep,
    setCurrentRepairStep,
    resetRepairProgress,
    saveVerification,
    sendChatMessage,
    speakText,
    stopSpeaking,
    isSpeaking,
    settings,
    updateSettings,
  } = useApp();

  const session = id ? getSessionById(id) : undefined;

  const [activeTab, setActiveTab] = useState<'diagnosis' | 'repair' | 'verify'>('diagnosis');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    session?.findings[0]?.id ?? null,
  );
  const [firmwareOpen, setFirmwareOpen] = useState(false);
  const [highlightedLine, setHighlightedLine] = useState<number | undefined>(undefined);
  const [chatOpen, setChatOpen] = useState(false);
  const [mobileFindingSheetOpen, setMobileFindingSheetOpen] = useState(false);

  if (!session) {
    return (
      <AppShell title="Workspace" backTo="/">
        <EmptyState
          title="Diagnostic session not found"
          description="This session may have been cleared from local storage. Start a fresh circuit capture or open a sample diagnosis."
          actionLabel="Start new diagnosis"
          onAction={() => navigate('/workspace/new')}
        />
      </AppShell>
    );
  }

  const activeFinding =
    session.findings.find((f) => f.id === selectedFindingId) ?? session.findings[0] ?? null;

  const repairSummary = computeRepairProgress(session.repairSteps);
  const currentStep =
    session.repairSteps[session.currentRepairStepIndex] ?? session.repairSteps[0];

  const handleSelectMarker = (findingId: string) => {
    setSelectedFindingId(findingId);
    if (window.innerWidth < 1024) {
      setMobileFindingSheetOpen(true);
    }
  };

  const handleJumpToCode = (line: number) => {
    setHighlightedLine(line);
    setFirmwareOpen(true);
    setTimeout(() => {
      document.getElementById('workspace-firmware-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleAskDrCircuit = (prefill?: string) => {
    setChatOpen(true);
    if (prefill) {
      sendChatMessage(session.id, prefill);
    }
  };

  return (
    <AppShell
      title={session.title}
      backTo="/"
      fullWidth
      rightAction={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setChatOpen(true)}
            aria-label="Open Dr. Circuit assistant chat"
          >
            <MascotAvatar pose="idle" size="xs" className="h-5 w-5 rounded-md border-0" />
            <span className="hidden sm:inline">Ask Dr. Circuit</span>
            <span className="sm:hidden">Chat</span>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/report/${session.id}`}>
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Report</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto max-w-[1360px] space-y-5">
        {/* Transparent Demo Data Notice */}
        {session.isDemoData && (
          <Alert variant="info" className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <Info className="h-4 w-4 text-[var(--dc-info)] shrink-0" />
              <span>
                <strong className="font-semibold">Demonstration analysis:</strong> Visual findings use
                sample diagnostic data (Gemma reasoning integration pending). Arduino firmware checks
                below run deterministically.
              </span>
            </div>
          </Alert>
        )}

        {/* Workspace Stage Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'diagnosis' | 'repair' | 'verify')}
          className="w-full"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList
              aria-label="Troubleshooting stage"
              className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto"
            >
              <TabsTrigger value="diagnosis" className="px-2 sm:px-4">
                <SearchCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="hidden sm:inline">Diagnosis ({session.findings.length})</span>
                <span className="sm:hidden">Diagnosis</span>
              </TabsTrigger>
              <TabsTrigger value="repair" className="px-2 sm:px-4">
                <Wrench className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="hidden sm:inline">
                  Guided repair ({repairSummary.completedCount}/{repairSummary.totalCount})
                </span>
                <span className="sm:hidden">Repair</span>
              </TabsTrigger>
              <TabsTrigger value="verify" className="px-2 sm:px-4">
                <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="hidden sm:inline">Re-verify</span>
                <span className="sm:hidden">Verify</span>
              </TabsTrigger>
            </TabsList>

            {activeTab === 'diagnosis' && (
              <Button
                type="button"
                size="sm"
                onClick={() => setActiveTab('repair')}
                className="hidden sm:inline-flex"
              >
                <Wrench className="h-4 w-4" />
                <span>Start guided repair</span>
              </Button>
            )}
          </div>

          {/* TAB 1: DIAGNOSIS WORKSPACE */}
          <TabsContent value="diagnosis" className="space-y-6 mt-5">
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left: Circuit photograph viewer */}
              <div className="min-w-0 lg:col-span-7 lg:sticky lg:top-20 space-y-4">
                <CircuitImageViewer
                  imageUrl={session.circuitImageUrl}
                  imageName={session.circuitImageName}
                  findings={session.findings}
                  selectedFindingId={selectedFindingId}
                  onSelectFinding={handleSelectMarker}
                />

                {/* Symptom summary strip */}
                <div className="rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-surface)] px-4 py-3.5 text-sm">
                  <span className="font-semibold text-[var(--dc-ink)] mr-2">Reported symptom:</span>
                  <span className="text-[var(--dc-plum)]">{session.symptomDescription}</span>
                </div>
              </div>

              {/* Right: Evidence-based findings panel */}
              <div className="min-w-0 lg:col-span-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="font-display text-base font-bold text-[var(--dc-ink)]">
                    Findings &amp; evidence
                  </h2>
                  <span className="text-xs text-[var(--dc-plum)]">
                    Click a card or marker to link
                  </span>
                </div>

                {session.findings.map((finding) => (
                  <FindingCard
                    key={finding.id}
                    finding={finding}
                    selected={finding.id === selectedFindingId}
                    onSelect={() => setSelectedFindingId(finding.id)}
                    onJumpToCode={handleJumpToCode}
                  />
                ))}

                <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                  <Button
                    type="button"
                    size="lg"
                    className="flex-1"
                    onClick={() => setActiveTab('repair')}
                  >
                    <Wrench className="h-4 w-4" />
                    <span>Begin guided repair</span>
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => setChatOpen(true)}
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Ask Dr. Circuit</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Expandable Bottom Firmware Section */}
            <section
              id="workspace-firmware-section"
              className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setFirmwareOpen((o) => !o)}
                aria-expanded={firmwareOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[var(--dc-rose-soft)]/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--dc-ink)] text-[var(--dc-ivory)] shrink-0">
                    <Code2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[var(--dc-ink)] truncate">
                      Arduino firmware · {session.firmwareFilename}
                    </h3>
                    <p className="text-xs text-[var(--dc-plum)] tabular-nums">
                      {session.firmwareObservations.length} deterministic pin observation
                      {session.firmwareObservations.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dc-coral)] shrink-0">
                  <span>{firmwareOpen ? 'Hide editor' : 'Expand firmware'}</span>
                  {firmwareOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {firmwareOpen && (
                <div className="border-t border-[var(--dc-border)] p-4 sm:p-5 space-y-4">
                  <FirmwareEditor
                    code={session.firmwareCode}
                    filename={session.firmwareFilename}
                    highlightedLine={highlightedLine}
                    height="280px"
                    onChange={(nextCode) => updateSessionFirmware(session.id, nextCode)}
                  />

                  {session.firmwareObservations.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {session.firmwareObservations.map((obs) => (
                        <div
                          key={obs.id}
                          className="rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-ivory-subtle)] p-3.5 text-xs space-y-1"
                        >
                          <p className="font-semibold text-[var(--dc-ink)]">
                            {obs.line ? `Line ${obs.line} · ` : ''}
                            {obs.title}
                          </p>
                          <p className="text-[var(--dc-plum)] leading-relaxed">{obs.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </TabsContent>

          {/* TAB 2: GUIDED REPAIR MODE */}
          <TabsContent value="repair" className="mx-auto max-w-3xl space-y-5 mt-5">
            <RepairProgress
              steps={session.repairSteps}
              currentIndex={session.currentRepairStepIndex}
              onSelectStep={(idx) => setCurrentRepairStep(session.id, idx)}
            />

            {currentStep && (
              <RepairStepCard
                step={currentStep}
                stepIndex={session.currentRepairStepIndex}
                totalSteps={session.repairSteps.length}
                allCompleted={repairSummary.allCompleted}
                isSpeaking={isSpeaking}
                isMuted={!settings.assistantSpeechEnabled}
                onConfirmStep={() => {
                  const res = confirmStep(session.id, session.currentRepairStepIndex);
                  if (res.completedAll) {
                    toast.success('All repair steps confirmed! Ready for re-verification.');
                  } else {
                    toast.success(`Step ${currentStep.stepNumber} confirmed`);
                  }
                }}
                onPrevStep={() =>
                  setCurrentRepairStep(session.id, Math.max(0, session.currentRepairStepIndex - 1))
                }
                onRepeatInstruction={(text) => {
                  if (!settings.assistantSpeechEnabled) {
                    toast.info('Assistant speech is muted in settings.');
                    return;
                  }
                  speakText(text);
                }}
                onToggleMute={() => {
                  if (isSpeaking) stopSpeaking();
                  updateSettings({ assistantSpeechEnabled: !settings.assistantSpeechEnabled });
                }}
                onAskDrCircuit={handleAskDrCircuit}
                onGoToReverify={() => setActiveTab('verify')}
                onResetSteps={() => resetRepairProgress(session.id)}
              />
            )}
          </TabsContent>

          {/* TAB 3: RE-VERIFICATION */}
          <TabsContent value="verify" className="mx-auto max-w-4xl mt-5">
            <BeforeAfterComparison
              session={session}
              onSaveVerification={(record) => saveVerification(session.id, record)}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Persistent Dr. Circuit Chat Drawer */}
      <Sheet open={chatOpen} onOpenChange={setChatOpen}>
        <SheetContent side="right" className="p-0 flex flex-col">
          <SheetHeader className="sr-only">
            <SheetTitle>Dr. Circuit Assistant</SheetTitle>
            <SheetDescription>
              Ask questions about circuit findings, wiring rows, and firmware pins.
            </SheetDescription>
          </SheetHeader>
          <AssistantChat
            session={session}
            onStartGuidedRepair={() => {
              setChatOpen(false);
              setActiveTab('repair');
            }}
          />
        </SheetContent>
      </Sheet>

      {/* Mobile Finding Detail Bottom Sheet when tapping a marker on small screens */}
      <Sheet open={mobileFindingSheetOpen} onOpenChange={setMobileFindingSheetOpen}>
        <SheetContent side="bottom" className="p-5 overflow-y-auto">
          <SheetHeader className="p-0 pb-3">
            <SheetTitle>
              {activeFinding ? `Finding #${activeFinding.number}` : 'Finding details'}
            </SheetTitle>
            <SheetDescription>Tap outside or close to return to your circuit photo.</SheetDescription>
          </SheetHeader>
          {activeFinding && (
            <FindingCard
              finding={activeFinding}
              selected
              onSelect={() => {}}
              onJumpToCode={(line) => {
                setMobileFindingSheetOpen(false);
                handleJumpToCode(line);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
