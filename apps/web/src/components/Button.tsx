import type { ButtonHTMLAttributes, PointerEvent } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'lg';

interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,border-color,color,opacity,transform,box-shadow] duration-[var(--k-duration)] disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.98]';

// Fills use accent (wine) with off-white text. Hover text uses accent-text: wine light on black is 2.6:1, so on dark it is off-white.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover',
  secondary: 'border border-line bg-surface text-fg hover:border-accent hover:text-accent-text',
  ghost: 'text-fg hover:text-accent-text',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3 text-sm',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: ButtonClassOptions = {}): string {
  return [BASE, 'k-btn', VARIANTS[variant], SIZES[size], fullWidth ? 'w-full' : '', className]
    .filter(Boolean)
    .join(' ');
}

/** While loading, the label stays in the accessibility tree (opacity, not visibility) so the button keeps its name. */
export function labelClasses(loading: boolean): string {
  return `inline-flex items-center justify-center gap-2${loading ? ' opacity-0' : ''}`;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
}

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  type = 'button',
  className,
  disabled,
  children,
  onPointerMove,
  ...rest
}: ButtonProps) {
  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
    onPointerMove?.(e);
  };
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onPointerMove={handlePointerMove}
      className={buttonClasses({ variant, size, fullWidth, className })}
    >
      <span className={labelClasses(loading)}>
        {children}
      </span>
      {loading && (
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-hidden="true"
          className="k-spinner absolute"
        >
          <circle cx="12" cy="12" r="9" opacity="0.25" />
          <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
