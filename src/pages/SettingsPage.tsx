import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, Sun, Moon, Accessibility, Cpu, Compass } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/layout/AppShell';
import { Switch } from '@/src/components/ui/primitives';
import { Button } from '@/src/components/ui/button';
import { HardwareCard } from '@/src/components/workspace/HardwareCard';
import { useApp } from '@/src/context/AppContext';
import { SUPPORTED_HARDWARE } from '@/src/data/mockDiagnosticService';
import type { HardwareId } from '@/src/types/circuit';

export function SettingsPage() {
  const navigate = useNavigate();
  const { settings, updateSettings, speakText } = useApp();

  const toggleDefaultHardware = (id: HardwareId) => {
    const exists = settings.defaultHardware.includes(id);
    const next = exists
      ? settings.defaultHardware.filter((item) => item !== id)
      : [...settings.defaultHardware, id];
    if (next.length === 0) {
      toast.info('Keep at least one default hardware item selected.');
      return;
    }
    updateSettings({ defaultHardware: next });
  };

  return (
    <AppShell title="Settings">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Voice & Speech */}
        <section
          aria-labelledby="settings-voice"
          className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--dc-rose-soft)] text-[var(--dc-coral)]">
              <Volume2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-voice" className="font-display text-base font-bold text-[var(--dc-ink)]">
                Voice &amp; assistant speech
              </h2>
              <p className="text-xs text-[var(--dc-plum)]">
                Control how Dr. Circuit speaks repair steps and listens to voice questions.
              </p>
            </div>
          </div>

          <div className="space-y-4 divide-y divide-[var(--dc-border)]">
            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <p className="text-sm font-semibold text-[var(--dc-ink)]">
                  Dr. Circuit speech playback
                </p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Allow audio narration during guided repair steps and assistant messages.
                </p>
              </div>
              <Switch
                checked={settings.assistantSpeechEnabled}
                onCheckedChange={(checked) => updateSettings({ assistantSpeechEnabled: checked })}
                aria-label="Toggle Dr. Circuit speech playback"
              />
            </div>

            <div className="pt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="voice-rate" className="font-semibold text-[var(--dc-ink)]">
                  Speech speed
                </label>
                <span className="font-mono text-xs text-[var(--dc-plum)] tabular-nums">
                  {settings.voiceRate.toFixed(1)}×
                </span>
              </div>
              <input
                id="voice-rate"
                type="range"
                min={0.7}
                max={1.4}
                step={0.1}
                value={settings.voiceRate}
                onChange={(e) => updateSettings({ voiceRate: Number(e.target.value) })}
                className="w-full accent-[var(--dc-coral)]"
              />
              <div className="flex items-center justify-between pt-1">
                <label htmlFor="voice-lang" className="text-xs font-medium text-[var(--dc-plum)]">
                  Voice recognition language
                </label>
                <select
                  id="voice-lang"
                  value={settings.voiceInputLanguage}
                  onChange={(e) => updateSettings({ voiceInputLanguage: e.target.value })}
                  className="rounded-xl border border-[var(--dc-border)] bg-[var(--dc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--dc-ink)]"
                >
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="de-DE">Deutsch</option>
                  <option value="fr-FR">Français</option>
                  <option value="es-ES">Español</option>
                </select>
              </div>
              <div className="pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!settings.assistantSpeechEnabled}
                  onClick={() =>
                    speakText('Hello from Dr. Circuit. Your audio guidance is ready for the bench.')
                  }
                >
                  Test voice playback
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Appearance */}
        <section
          aria-labelledby="settings-theme"
          className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 space-y-4"
        >
          <div>
            <h2 id="settings-theme" className="font-display text-base font-bold text-[var(--dc-ink)]">
              Appearance
            </h2>
            <p className="text-xs text-[var(--dc-plum)]">
              Warm ivory light mode is default; circuit viewers and Arduino code stay high-contrast dark in both modes.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              aria-pressed={settings.theme === 'light'}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                settings.theme === 'light'
                  ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/60'
                  : 'border-[var(--dc-border)] hover:border-[var(--dc-coral)]/40'
              }`}
            >
              <Sun className="h-5 w-5 text-[var(--dc-coral)] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[var(--dc-ink)]">Warm light</p>
                <p className="text-xs text-[var(--dc-plum)]">Ivory &amp; coral palette</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              aria-pressed={settings.theme === 'dark'}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                settings.theme === 'dark'
                  ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/60'
                  : 'border-[var(--dc-border)] hover:border-[var(--dc-coral)]/40'
              }`}
            >
              <Moon className="h-5 w-5 text-[var(--dc-coral)] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[var(--dc-ink)]">Dark studio</p>
                <p className="text-xs text-[var(--dc-plum)]">Low-glare bench theme</p>
              </div>
            </button>
          </div>
        </section>

        {/* Default Hardware */}
        <section
          aria-labelledby="settings-hardware"
          className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--dc-rose-soft)] text-[var(--dc-coral)]">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="settings-hardware"
                className="font-display text-base font-bold text-[var(--dc-ink)]"
              >
                Default hardware kit
              </h2>
              <p className="text-xs text-[var(--dc-plum)]">
                Pre-selected whenever you start a new diagnosis session.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SUPPORTED_HARDWARE.map((item) => (
              <HardwareCard
                key={item.id}
                item={item}
                selectable
                compact
                selected={settings.defaultHardware.includes(item.id)}
                onToggle={toggleDefaultHardware}
              />
            ))}
          </div>
        </section>

        {/* Accessibility */}
        <section
          aria-labelledby="settings-a11y"
          className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--dc-rose-soft)] text-[var(--dc-coral)]">
              <Accessibility className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-a11y" className="font-display text-base font-bold text-[var(--dc-ink)]">
                Accessibility
              </h2>
              <p className="text-xs text-[var(--dc-plum)]">
                Adjust motion and text scale for comfortable reading at the workbench.
              </p>
            </div>
          </div>

          <div className="space-y-4 divide-y divide-[var(--dc-border)]">
            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <p className="text-sm font-semibold text-[var(--dc-ink)]">Reduce motion</p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Disable mascot pose transitions and panel animations.
                </p>
              </div>
              <Switch
                checked={settings.reducedMotion}
                onCheckedChange={(checked) => updateSettings({ reducedMotion: checked })}
                aria-label="Toggle reduced motion"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-4">
              <div>
                <p className="text-sm font-semibold text-[var(--dc-ink)]">Larger readable text</p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Increase base interface typography for hands-free bench legibility.
                </p>
              </div>
              <Switch
                checked={settings.largeText}
                onCheckedChange={(checked) => updateSettings({ largeText: checked })}
                aria-label="Toggle larger readable text"
              />
            </div>
          </div>
        </section>

        {/* Onboarding replay */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--dc-ink)]">Doctor Circuit introduction</p>
            <p className="text-xs text-[var(--dc-plum)]">
              Revisit the onboarding overview with Dr. Circuit anytime.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => navigate('/onboarding')}>
            <Compass className="h-4 w-4 text-[var(--dc-coral)]" />
            <span>Open onboarding</span>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
