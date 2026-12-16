import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { MascotAvatar } from './MascotAvatar';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';
import type { MascotPose } from '@/src/types/circuit';

export interface MascotMessageProps {
  message: string;
  pose?: MascotPose;
  title?: string;
  subtitle?: string;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  actions?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function MascotMessage({
  message,
  pose = 'speaking',
  title = 'Dr. Circuit',
  subtitle,
  onSpeak,
  isSpeaking = false,
  actions,
  compact = false,
  className,
}: MascotMessageProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3.5 rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-rose-soft)]/70 p-4 sm:p-5',
        compact && 'p-3.5 rounded-2xl',
        className,
      )}
    >
      <MascotAvatar pose={pose} size={compact ? 'sm' : 'md'} animate={isSpeaking} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-sm font-bold text-[var(--dc-ink)]">{title}</span>
            {subtitle && (
              <span className="text-xs text-[var(--dc-plum)]">{subtitle}</span>
            )}
          </div>
          {onSpeak && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onSpeak}
              aria-label={isSpeaking ? 'Stop reading message aloud' : 'Read Dr. Circuit message aloud'}
            >
              {isSpeaking ? (
                <VolumeX className="h-4 w-4 text-[var(--dc-coral)]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
        <p className="text-sm leading-relaxed text-[var(--dc-ink)]/90">{message}</p>
        {actions && <div className="pt-2 flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
