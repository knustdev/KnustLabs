import { cloneElement, useEffect, useId, useState, type ReactElement } from 'react';
import './surfaces.css';

/** Escape closes an open tooltip. Exported for testing. */
export function closeOnEscape(e: { key: string }, close: () => void) {
  if (e.key === 'Escape') close();
}

/** Wraps one focusable child. Opens on hover/focus; closes on blur, leave or Esc. */
export function Tooltip({ text, children }: { text: string; children: ReactElement<{ 'aria-describedby'?: string }> }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => closeOnEscape(e, () => setOpen(false));
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <span
      className="kp-tip"
      data-open={open}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      <span role="tooltip" id={id} className="kp-tip-bubble">{text}</span>
    </span>
  );
}
