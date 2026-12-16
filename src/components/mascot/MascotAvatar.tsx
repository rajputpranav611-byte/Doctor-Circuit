import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import type { MascotPose } from '@/src/types/circuit';

const POSE_ASSETS: Record<MascotPose, { src: string; bg: string; alt: string }> = {
  idle: {
    src: '/assets/mascot/dr-circuit-icon.png',
    bg: 'bg-[#FBE6EC]',
    alt: 'Dr. Circuit mascot looking friendly with round black glasses',
  },
  speaking: {
    src: '/assets/mascot/dr-circuit-welcome.png',
    bg: 'bg-[#FFF5EB]',
    alt: 'Dr. Circuit mascot gesturing warmly while explaining',
  },
  listening: {
    src: '/assets/mascot/dr-circuit-thinking.png',
    bg: 'bg-white',
    alt: 'Dr. Circuit mascot raising a paw to listen carefully',
  },
  thinking: {
    src: '/assets/mascot/dr-circuit-thinking.png',
    bg: 'bg-white',
    alt: 'Dr. Circuit mascot adjusting glasses thoughtfully',
  },
  celebrating: {
    src: '/assets/mascot/dr-circuit-winking.png',
    bg: 'bg-[#E5F0FF]',
    alt: 'Dr. Circuit mascot winking happily after a completed repair step',
  },
  asking_evidence: {
    src: '/assets/mascot/dr-circuit-thinking.png',
    bg: 'bg-white',
    alt: 'Dr. Circuit mascot asking for closer circuit evidence',
  },
};

export interface MascotAvatarProps {
  pose?: MascotPose;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  animate?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MascotAvatarProps['size']>, string> = {
  xs: 'h-8 w-8 rounded-xl',
  sm: 'h-10 w-10 rounded-2xl',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-20 w-20 rounded-3xl',
  xl: 'h-28 w-28 rounded-3xl',
  hero: 'h-48 w-64 sm:h-56 sm:w-80 rounded-3xl',
};

export function MascotAvatar({
  pose = 'idle',
  size = 'sm',
  animate = false,
  className,
}: MascotAvatarProps) {
  const asset = POSE_ASSETS[pose];
  const [imgError, setImgError] = React.useState(false);

  const motionProps = animate
    ? pose === 'speaking'
      ? { animate: { y: [0, -3, 0] }, transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' as const } }
      : pose === 'listening'
        ? { animate: { scale: [1, 1.03, 1] }, transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const } }
        : pose === 'celebrating'
          ? { animate: { rotate: [0, -3, 3, 0] }, transition: { duration: 0.7, ease: 'easeInOut' as const } }
          : { animate: { y: [0, -2, 0] }, transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const } }
    : {};

  return (
    <motion.div
      {...motionProps}
      className={cn(
        'relative shrink-0 overflow-hidden border border-[var(--dc-border)] select-none',
        asset.bg,
        SIZE_CLASSES[size],
        className,
      )}
    >
      {!imgError ? (
        <img
          src={asset.src}
          alt={asset.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={cn(
            'h-full w-full',
            size === 'hero'
              ? 'object-contain p-1'
              : pose === 'speaking'
                ? 'object-cover object-[50%_18%] scale-125'
                : 'object-cover object-top',
          )}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[var(--dc-rose-soft)] font-display text-xs font-bold text-[var(--dc-coral)]">
          DC
        </div>
      )}
    </motion.div>
  );
}
