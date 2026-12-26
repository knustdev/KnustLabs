type MarkVariant = 'color' | 'mono';

/** K monogram: stem + two arms meeting at a black node (the only black detail). */
export function KnustMark({ variant = 'color', className }: { variant?: MarkVariant; className?: string }) {
  const mono = variant === 'mono';
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect
        x={mono ? 1.5 : 0}
        y={mono ? 1.5 : 0}
        width={mono ? 61 : 64}
        height={mono ? 61 : 64}
        rx="14"
        fill={mono ? 'none' : '#721c2d'}
        stroke={mono ? 'currentColor' : undefined}
        strokeWidth={mono ? 3 : undefined}
      />
      <rect x="17" y="14" width="8" height="36" fill={mono ? 'currentColor' : '#ffffff'} />
      <path d="M27 32 45 15M27 32 45 49" stroke={mono ? 'currentColor' : '#ffffff'} strokeWidth="8" fill="none" />
      <rect x="25" y="28" width="8" height="8" fill={mono ? 'currentColor' : '#0a0a0a'} />
    </svg>
  );
}

/** Horizontal lockup: mark + "Knust" (serif) + "Labs" (sans). */
export function KnustLogo({ mono = false }: { mono?: boolean }) {
  return (
    <span className="kn-logo">
      <KnustMark variant={mono ? 'mono' : 'color'} className="kn-logo-mark" />
      <span className="kn-logo-text">
        <span className="kn-logo-name">Knust</span>{' '}
        <span className="kn-logo-sub">Labs</span>
      </span>
    </span>
  );
}
