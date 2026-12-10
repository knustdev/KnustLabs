/** Decorative ruler with ticks. Hidden from assistive tech. */
export function Ruler({ plain = false, className }: { plain?: boolean; className?: string }) {
  return <span aria-hidden="true" className={['ui-ruler', plain && 'ui-ruler--plain', className].filter(Boolean).join(' ')} />;
}

/** Semantic separator (hr). */
export function Divider({ className }: { className?: string }) {
  return <hr className={['ui-divider', className].filter(Boolean).join(' ')} />;
}
