import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-full text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dc-coral)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--dc-coral)] text-white hover:bg-[var(--dc-coral-hover)] shadow-xs',
        ink:
          'bg-[var(--dc-ink)] text-[var(--dc-ivory)] hover:opacity-90 shadow-xs',
        secondary:
          'bg-[var(--dc-rose-soft)] text-[var(--dc-ink)] hover:bg-[var(--dc-rose)]',
        outline:
          'border border-[var(--dc-border)] bg-[var(--dc-surface)] text-[var(--dc-ink)] hover:bg-[var(--dc-rose-soft)]',
        ghost:
          'text-[var(--dc-plum)] hover:bg-[var(--dc-rose-soft)] hover:text-[var(--dc-ink)]',
        destructive:
          'bg-[var(--dc-fault)] text-white hover:opacity-90',
        link:
          'text-[var(--dc-coral)] underline-offset-4 hover:underline rounded-none px-0',
      },
      size: {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 px-4 text-xs',
        lg: 'h-12 px-7 text-base',
        icon: 'h-11 w-11 p-0',
        'icon-sm': 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
