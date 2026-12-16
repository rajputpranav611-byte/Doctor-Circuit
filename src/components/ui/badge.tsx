import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[var(--dc-rose-soft)] text-[var(--dc-ink)] border-[var(--dc-border)]',
        verified:
          'bg-[var(--dc-verified-bg)] text-[var(--dc-verified)] border-[var(--dc-verified-border)]',
        warning:
          'bg-[var(--dc-warning-bg)] text-[var(--dc-warning)] border-[var(--dc-warning-border)]',
        fault: 'bg-[var(--dc-fault-bg)] text-[var(--dc-fault)] border-[var(--dc-fault-border)]',
        info: 'bg-[var(--dc-info-bg)] text-[var(--dc-info)] border-[var(--dc-info-border)]',
        outline: 'bg-transparent text-[var(--dc-plum)] border-[var(--dc-border)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
