import React, { useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { toast } from 'sonner';
import { Textarea } from '@/src/components/ui/input';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';

export interface SymptomInputProps {
  value: string;
  onChange: (val: string) => void;
  error?: string;
  examples?: string[];
}

const DEFAULT_EXAMPLES = [
  'My LDR sensor is not responding.',
  'Serial Monitor prints floating random numbers even in the dark.',
  'My SG90 servo hums and jitters instead of sweeping smoothly.',
];

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SymptomInput({
  value,
  onChange,
  error,
  examples = DEFAULT_EXAMPLES,
}: SymptomInputProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const toggleVoiceDictation = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRec) {
      toast.info('Browser voice dictation is unavailable here. Inserting an example symptom you can edit.');
      if (!value.trim()) {
        onChange('My LDR sensor is not responding when I cover it with my hand.');
      }
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          onChange(value ? `${value.trim()} ${transcript}` : transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        toast.info('Microphone unavailable — type your symptom directly.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Textarea
          id="symptom-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Describe what you observe, e.g. "My LDR sensor is not responding."'
          aria-invalid={Boolean(error)}
          className={cn(
            'pr-14 min-h-[120px] rounded-3xl',
            error && 'border-[var(--dc-fault)] focus-visible:ring-[var(--dc-fault)]',
          )}
        />
        <Button
          type="button"
          size="icon"
          variant={listening ? 'default' : 'secondary'}
          onClick={toggleVoiceDictation}
          aria-label={listening ? 'Stop voice symptom dictation' : 'Dictate symptom with microphone'}
          className="absolute bottom-3 right-3 h-10 w-10"
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
      </div>

      {listening && (
        <p className="text-xs font-semibold text-[var(--dc-coral)]">
          Listening for your symptom description... tap the microphone button to stop.
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--dc-fault)]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[var(--dc-plum)]">Quick examples:</span>
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => onChange(ex)}
            className="rounded-full border border-[var(--dc-border)] bg-[var(--dc-surface)] px-3 py-1 text-xs font-medium text-[var(--dc-plum)] transition-colors hover:border-[var(--dc-coral)] hover:text-[var(--dc-ink)] text-left"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
