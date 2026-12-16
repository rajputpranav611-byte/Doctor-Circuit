import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Volume2, VolumeX } from 'lucide-react';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { VoiceControl } from './VoiceControl';
import { useApp } from '@/src/context/AppContext';
import type { DiagnosticSession, MascotPose } from '@/src/types/circuit';

export interface AssistantChatProps {
  session: DiagnosticSession;
  onStartGuidedRepair?: () => void;
}

export function AssistantChat({ session, onStartGuidedRepair }: AssistantChatProps) {
  const { sendChatMessage, clearChat, speakText, stopSpeaking, isSpeaking, settings, updateSettings } =
    useApp();
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.chatMessages.length, thinking]);

  const submitQuestion = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (clean.toLowerCase().includes('start guided repair') && onStartGuidedRepair) {
      onStartGuidedRepair();
      return;
    }
    setDraft('');
    setThinking(true);
    setTimeout(() => {
      sendChatMessage(session.id, clean);
      setThinking(false);
    }, 320);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(draft);
  };

  const lastAssistantMsg = [...session.chatMessages]
    .reverse()
    .find((m) => m.sender === 'dr-circuit');

  const currentPose: MascotPose = listening
    ? 'listening'
    : thinking
      ? 'thinking'
      : isSpeaking
        ? 'speaking'
        : lastAssistantMsg?.pose ?? 'idle';

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--dc-surface)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--dc-border)] px-5 py-4 pr-16">
        <div className="flex items-center gap-3 min-w-0">
          <MascotAvatar pose={currentPose} size="sm" animate={thinking || isSpeaking || listening} />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-[var(--dc-ink)] truncate">
              Dr. Circuit
            </h3>
            <p className="text-xs text-[var(--dc-plum)] truncate">
              Technical companion · Demo responses
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              if (isSpeaking) stopSpeaking();
              updateSettings({ assistantSpeechEnabled: !settings.assistantSpeechEnabled });
            }}
            aria-label={
              settings.assistantSpeechEnabled ? 'Mute Dr. Circuit audio' : 'Enable Dr. Circuit audio'
            }
          >
            {settings.assistantSpeechEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-[var(--dc-plum)]" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => clearChat(session.id)}
            aria-label="Clear conversation"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {session.chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-[var(--dc-ink)] text-[var(--dc-ivory)] rounded-br-md'
                    : 'bg-[var(--dc-rose-soft)]/70 text-[var(--dc-ink)] border border-[var(--dc-border)] rounded-bl-md'
                }`}
              >
                <p>{msg.text}</p>
                {!isUser && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--dc-plum)]">
                    <span>Demo guidance</span>
                    <button
                      type="button"
                      onClick={() => (isSpeaking ? stopSpeaking() : speakText(msg.text))}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--dc-ink)] hover:text-[var(--dc-coral)]"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Listen</span>
                    </button>
                  </div>
                )}
              </div>

              {!isUser && msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                  {msg.suggestedFollowUps.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitQuestion(q)}
                      className="rounded-full border border-[var(--dc-border)] bg-[var(--dc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--dc-ink)] transition-colors hover:border-[var(--dc-coral)] hover:text-[var(--dc-coral)] text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-center gap-2.5 text-xs text-[var(--dc-plum)]">
            <MascotAvatar pose="thinking" size="xs" animate />
            <span>Dr. Circuit is reviewing your circuit details…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--dc-border)] bg-[var(--dc-surface)] p-3.5 sm:p-4"
      >
        <div className="flex items-center gap-2">
          <VoiceControl
            onTranscript={(t) => submitQuestion(t)}
            onListeningChange={setListening}
          />
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about a wire, pin, or measurement..."
            aria-label="Message Dr. Circuit"
            className="flex-1 rounded-full"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!draft.trim() || thinking}
            aria-label="Send message to Dr. Circuit"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
