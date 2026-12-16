import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Camera, SearchCheck, Wrench, ArrowRight, PlayCircle } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { useApp } from '@/src/context/AppContext';

const STEPS = [
  {
    number: '01',
    title: 'Capture',
    description:
      'Snap a clear breadboard photograph, attach your Arduino .ino sketch, and describe the symptom.',
    icon: Camera,
  },
  {
    number: '02',
    title: 'Diagnose',
    description:
      'Review numbered visual markers cross-referenced with deterministic pin checks — never guesswork presented as certainty.',
    icon: SearchCheck,
  },
  {
    number: '03',
    title: 'Repair',
    description:
      'Follow one calm step at a time with Dr. Circuit, then capture a follow-up photo to verify your changes.',
    icon: Wrench,
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { completeOnboarding } = useApp();

  const handleGetStarted = () => {
    completeOnboarding();
    navigate('/');
  };

  const handleExploreDemo = () => {
    completeOnboarding();
    navigate('/workspace/demo-ldr-divider');
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      {/* Minimal top header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <MascotAvatar pose="idle" size="xs" className="border-0 shadow-xs" />
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--dc-ink)]">
            Doctor Circuit
          </span>
        </div>
        <button
          type="button"
          onClick={handleGetStarted}
          className="text-sm font-semibold text-[var(--dc-plum)] hover:text-[var(--dc-ink)] transition-colors"
        >
          Skip to dashboard
        </button>
      </header>

      {/* Main split hero */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-12 pt-4 sm:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left copy + actions */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-6"
          >
            <p className="text-sm font-semibold text-[var(--dc-coral)]">
              See it. Understand it. Fix it. Verify it.
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.08] tracking-tight text-[var(--dc-ink)]">
              Your circuit troubleshooting companion.
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--dc-plum)]">
              Meet <strong className="font-semibold text-[var(--dc-ink)]">Dr. Circuit</strong>.
              Combine breadboard photos, Arduino firmware, and the symptoms you observe to pinpoint
              wiring mismatches, follow guided repairs, and verify every fix with real evidence.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Button size="lg" onClick={handleGetStarted} className="sm:w-auto">
                <span>Get started</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={handleExploreDemo} className="sm:w-auto">
                <PlayCircle className="h-4 w-4 text-[var(--dc-coral)]" />
                <span>Explore demo</span>
              </Button>
            </div>

            <p className="text-xs text-[var(--dc-plum)]">
              Built for Arduino Uno, breadboards, LDR sensors, resistors, and micro servos ·
              Interactive demonstration mode ready for Gemma integration.
            </p>
          </motion.div>

          {/* Right Dr. Circuit hero portrait card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative w-full max-w-md rounded-[32px] border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 sm:p-8 text-center">
              <div className="mx-auto flex items-center justify-center rounded-3xl bg-[#FFF5EB] p-4 border border-[var(--dc-border)]/70">
                <img
                  src="/assets/mascot/dr-circuit-welcome.png"
                  alt="Dr. Circuit welcoming you to the workbench"
                  referrerPolicy="no-referrer"
                  className="h-52 sm:h-64 w-auto object-contain"
                />
              </div>
              <div className="mt-5 space-y-1">
                <p className="font-display text-lg font-bold text-[var(--dc-ink)]">
                  Hi, I&apos;m Dr. Circuit
                </p>
                <p className="text-sm text-[var(--dc-plum)] leading-relaxed">
                  Let&apos;s trace your wires, read your sketch, and test one clear step at a time.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Three steps strip */}
        <section aria-label="How Doctor Circuit works" className="mt-14 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[var(--dc-coral)] tabular-nums">
                    {step.number}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--dc-rose-soft)] text-[var(--dc-ink)]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <h2 className="font-display text-lg font-bold text-[var(--dc-ink)]">
                  {step.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dc-plum)]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
