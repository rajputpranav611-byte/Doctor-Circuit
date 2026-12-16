import * as React from 'react';
import { cn } from '@/src/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-surface)] px-4 py-2 text-sm text-[var(--dc-ink)] placeholder:text-[var(--dc-plum)]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[110px] w-full rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-surface)] px-4 py-3 text-sm text-[var(--dc-ink)] placeholder:text-[var(--dc-plum)]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = 'Textarea';

export { Input, Textarea };
