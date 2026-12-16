import React, { useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';

export interface VoiceControlProps {
  onTranscript: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  isSpeaking?: boolean;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onRepeatSpeech?: () => void;
  holdToTalk?: boolean;
  className?: string;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceControl({
  onTranscript,
  onListeningChange,
  isSpeaking = false,
  isMuted = false,
  onToggleMute,
  onRepeatSpeech,
  holdToTalk = false,
  className,
}: VoiceControlProps) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecLike | null>(null);

  const setListenState = (next: boolean) => {
    setListening(next);
    onListeningChange?.(next);
  };

  const startListening = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike; webkitSpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setListenState(true);
      toast.info('Voice capture simulated in this browser — sending a follow-up prompt.');
      setTimeout(() => {
        setListenState(false);
        onTranscript('How do I verify the signal wire on pin A0?');
      }, 650);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.onresult = (e) => {
        const transcript = e.results[0]?.[0]?.transcript;
        if (transcript) onTranscript(transcript);
      };
      rec.onerror = () => {
        setListenState(false);
        toast.info('Microphone unavailable — you can type your question anytime.');
      };
      rec.onend = () => setListenState(false);
      recRef.current = rec;
      setListenState(true);
      rec.start();
    } catch {
      setListenState(false);
    }
  };

  const stopListening = () => {
    recRef.current?.stop();
    setListenState(false);
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {holdToTalk ? (
        <Button
          type="button"
          variant={listening ? 'default' : 'ink'}
          size="default"
          onPointerDown={startListening}
          onPointerUp={stopListening}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              if (listening) stopListening();
              else startListening();
            }
          }}
          aria-pressed={listening}
          className="min-h-[44px] select-none"
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{listening ? 'Listening… release to send' : 'Hold to talk'}</span>
        </Button>
      ) : (
        <Button
          type="button"
          variant={listening ? 'default' : 'secondary'}
          size="icon"
          onClick={() => (listening ? stopListening() : startListening())}
          aria-label={listening ? 'Stop listening' : 'Speak to Dr. Circuit'}
          aria-pressed={listening}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
      )}

      {onRepeatSpeech && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRepeatSpeech}
          aria-label="Play audio instruction"
          className="min-h-[44px]"
        >
          <Volume2 className={cn('h-4 w-4', isSpeaking && 'text-[var(--dc-coral)]')} />
          <span>{isSpeaking ? 'Speaking…' : 'Read aloud'}</span>
        </Button>
      )}

      {onToggleMute && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute Dr. Circuit speech' : 'Mute Dr. Circuit speech'}
          aria-pressed={isMuted}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-[var(--dc-plum)]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[var(--dc-ink)]" />
          )}
        </Button>
      )}
    </div>
  );
}
