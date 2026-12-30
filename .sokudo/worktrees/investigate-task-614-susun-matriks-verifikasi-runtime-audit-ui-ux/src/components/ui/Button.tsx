import { forwardRef, ReactNode } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  asChild?: boolean;
  children: ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      asChild = false,
      className = '',
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles = `
      button-interaction inline-flex items-center justify-center font-medium rounded-full
      disabled:opacity-50
      focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background
      border-none cursor-pointer
    `;

    const variants = {
      primary:
        'bg-button-bg text-button-text hover:bg-primary active:bg-primary-hover',
      secondary:
        'bg-button-bg-alt text-button-text-alt border border-border hover:text-primary active:text-primary-hover',
      danger:
        'bg-button-danger-bg text-button-danger-text hover:bg-button-danger-hover active:bg-button-danger-hover',
    };

    const sizes = {
      sm: 'min-h-11 min-w-11 px-4 py-2 text-sm',
      md: 'px-6 py-3 text-sm',
      lg: 'px-8 py-4 text-base',
    };

    const classes = cn(baseStyles, variants[variant], sizes[size], className);
    const ariaBusy = isLoading ? true : props['aria-busy'] ?? false;

    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={classes}
          {...props}
        >
          {children}
        </Slot>
      );
    }

    return (
      <button
        {...props}
        ref={ref}
        disabled={disabled || isLoading}
        className={classes}
        aria-busy={ariaBusy}
      >
        {isLoading ? (
          <span className="relative inline-grid">
            <span className="opacity-0">{children}</span>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <span className="size-4 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none" />
            </span>
          </span>
        ) : children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
