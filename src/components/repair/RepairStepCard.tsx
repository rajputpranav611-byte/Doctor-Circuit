import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  RotateCcw,
  HelpCircle,
  MessageSquare,
  ShieldAlert,
  Camera,
} from 'lucide-react';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { Button } from '@/src/components/ui/button';
import { Alert } from '@/src/components/ui/primitives';
import { VoiceControl } from '@/src/components/assistant/VoiceControl';
import type { MascotPose, RepairStep } from '@/src/types/circuit';

export interface RepairStepCardProps {
  step: RepairStep;
  stepIndex: number;
  totalSteps: number;
  allCompleted: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  onConfirmStep: () => void;
  onPrevStep: () => void;
  onRepeatInstruction: (text: string) => void;
  onToggleMute: () => void;
  onAskDrCircuit: (prefill?: string) => void;
  onGoToReverify: () => void;
  onResetSteps: () => void;
}

export function RepairStepCard({
  step,
  stepIndex,
  totalSteps,
  allCompleted,
  isSpeaking,
  isMuted,
  onConfirmStep,
  onPrevStep,
  onRepeatInstruction,
  onToggleMute,
  onAskDrCircuit,
  onGoToReverify,
  onResetSteps,
}: RepairStepCardProps) {
  const [showHelp, setShowHelp] = useState(false);
  const [listening, setListening] = useState(false);

  const pose: MascotPose = allCompleted
    ? 'celebrating'
    : listening
      ? 'listening'
      : showHelp
        ? 'asking_evidence'
        : isSpeaking
          ? 'speaking'
          : 'speaking';

  const speechScript = `Step ${step.stepNumber} of ${totalSteps}. ${step.title}. ${step.instruction} ${step.checkQuestion}`;

  if (allCompleted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[var(--dc-verified-border)] bg-[var(--dc-surface)] p-6 sm:p-8 text-center space-y-6"
      >
        <div className="flex justify-center">
          <MascotAvatar pose="celebrating" size="xl" animate />
        </div>
        <div className="mx-auto max-w-lg space-y-2">
          <p className="font-mono text-xs font-semibold text-[var(--dc-verified)]">
            All {totalSteps} repair steps confirmed
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--dc-ink)]">
            Great work on the bench!
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--dc-plum)]">
            Next, let&apos;s capture a fresh photograph of your updated breadboard so we can compare
            before and after — and confirm your electrical readings before marking this resolved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <Button size="lg" onClick={onGoToReverify}>
            <Camera className="h-4 w-4" />
            <span>Re-verify updated circuit</span>
          </Button>
          <Button size="lg" variant="outline" onClick={() => onAskDrCircuit()}>
            <MessageSquare className="h-4 w-4" />
            <span>Ask Dr. Circuit</span>
          </Button>
          <Button size="lg" variant="ghost" onClick={onResetSteps}>
            <RotateCcw className="h-4 w-4" />
            <span>Review steps again</span>
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step.id}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -12 }}
        transition={{ duration: 0.2 }}
        className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4"
      >
        {/* Mascot + Step Heading */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <MascotAvatar pose={pose} size="md" animate={isSpeaking || listening} />
          <div className="space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--dc-coral)] font-mono tabular-nums">
              <span>
                Step {step.stepNumber} of {totalSteps}
              </span>
              {step.completed && (
                <span className="text-[var(--dc-verified)]">· Confirmed</span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--dc-ink)] leading-snug">
              {step.title}
            </h2>
          </div>
        </div>

        {/* Focused single instruction */}
        <div className="rounded-3xl bg-[var(--dc-ivory-subtle)] border border-[var(--dc-border)]/80 p-4 sm:p-5 space-y-2.5">
          <p className="text-base sm:text-[17px] leading-relaxed text-[var(--dc-ink)] font-medium">
            {step.instruction}
          </p>
          <p className="text-sm text-[var(--dc-plum)]">
            <strong className="text-[var(--dc-ink)]">Confirm before advancing:</strong>{' '}
            {step.checkQuestion}
          </p>
        </div>

        {step.safetyNote && (
          <Alert variant="warning" className="flex items-start gap-3 py-3">
            <ShieldAlert className="h-5 w-5 text-[var(--dc-warning)] shrink-0 mt-0.5" />
            <p className="text-sm">{step.safetyNote}</p>
          </Alert>
        )}

        {/* Expandable Help Drawer */}
        {showHelp && (
          <Alert variant="info" className="space-y-2">
            <p className="font-semibold text-sm text-[var(--dc-ink)]">Dr. Circuit hint</p>
            <p className="text-sm text-[var(--dc-plum)]">{step.helpHint}</p>
            <div className="pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  onAskDrCircuit(`I need help with Step ${step.stepNumber}: ${step.title}`)
                }
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Discuss this step with Dr. Circuit</span>
              </Button>
            </div>
          </Alert>
        )}

        {/* Voice & Audio Controls (thumb friendly) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-[var(--dc-border)] py-3">
          <VoiceControl
            holdToTalk
            isSpeaking={isSpeaking}
            isMuted={isMuted}
            onListeningChange={setListening}
            onTranscript={(t) => onAskDrCircuit(t)}
            onRepeatSpeech={() => onRepeatInstruction(speechScript)}
            onToggleMute={onToggleMute}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRepeatInstruction(speechScript)}
              className="min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Repeat instruction</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowHelp((h) => !h)}
              aria-expanded={showHelp}
              className="min-h-[44px]"
            >
              <HelpCircle className="h-4 w-4" />
              <span>I need help</span>
            </Button>
          </div>
        </div>

        {/* Primary Step Confirmation Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onPrevStep}
              disabled={stepIndex === 0}
              className="flex-1 sm:flex-none min-h-[48px]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous step</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onAskDrCircuit()}
              className="flex-1 sm:flex-none min-h-[48px]"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Ask Dr. Circuit</span>
            </Button>
          </div>

          <Button
            type="button"
            size="lg"
            onClick={() => {
              setShowHelp(false);
              onConfirmStep();
            }}
            className="min-h-[52px] sm:min-w-[210px]"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{stepIndex === totalSteps - 1 ? 'Done, finish repair' : 'Done, next step'}</span>
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
