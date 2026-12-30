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
      font-medium rounded-full
      transition-colors duration-200 disabled:opacity-50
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
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3 text-sm',
      lg: 'px-8 py-4 text-base',
    };

    const classes = cn(baseStyles, variants[variant], sizes[size], className);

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
        ref={ref}
        disabled={disabled || isLoading}
        className={classes}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? '...' : children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
