/** Loading placeholder. One status region announces the label; bars are decorative. The pulse is off under prefers-reduced-motion (CSS). */
export function Skeleton({ lines = 1, block = false, label = 'Carregando' }: { lines?: number; block?: boolean; label?: string }) {
  const count = Math.max(1, Math.floor(lines));
  return (
    <div role="status" aria-busy="true" className={block ? 'ui-skel ui-skel--block' : 'ui-skel'}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} aria-hidden="true" className="ui-skel-bar" />
      ))}
    </div>
  );
}
