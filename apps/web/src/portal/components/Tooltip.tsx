import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import './surfaces.css';

/** Escape closes an open tooltip. Exported for testing. */
export function closeOnEscape(e: { key: string }, close: () => void) {
  if (e.key === 'Escape') close();
}

/** Wraps one focusable child. Opens on hover/focus; closes on blur, leave or Esc. */
export function Tooltip({ text, children, side = 'top' }: { text: string; children: ReactElement<{ 'aria-describedby'?: string }>; side?: 'top' | 'right' }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => closeOnEscape(e, () => setOpen(false));
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Ao lado, o balão é fixed para não ser cortado por overflow (sidebar). CSSOM é permitido pela CSP; atributo style não.
  useEffect(() => {
    if (!open || side !== 'right') return;
    const place = () => {
      const anchor = rootRef.current?.getBoundingClientRect();
      const bubble = bubbleRef.current;
      if (!anchor || !bubble) return;
      bubble.style.left = `${anchor.right + 8}px`;
      bubble.style.top = `${anchor.top + anchor.height / 2}px`;
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, side]);

  return (
    <span
      ref={rootRef}
      className="kp-tip"
      data-open={open}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      <span ref={bubbleRef} role="tooltip" id={id} className={side === 'right' ? 'kp-tip-bubble kp-tip-bubble--right' : 'kp-tip-bubble'}>{text}</span>
    </span>
  );
}
