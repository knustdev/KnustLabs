const CARDS = [
  [70, 46],
  [204, 46],
  [70, 118],
  [204, 118],
] as const;

/**
 * Still picture of the story stage: the notebook, open, with the four agents. Colors come from classes that read design
 * tokens, so no inline style.
 */
export function FlowPoster() {
  return (
    <svg className="lb-poster" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <rect className="lb-poster-shell" x="50" y="14" width="300" height="194" rx="12" />
      <rect className="lb-poster-screen" x="60" y="24" width="280" height="174" rx="4" />
      {CARDS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect className="lb-poster-card" x={x} y={y} width="126" height="64" rx="6" />
          <rect className="lb-poster-line" x={x + 10} y={y + 12} width="62" height="7" rx="3" />
          <rect className="lb-poster-line" x={x + 10} y={y + 28} width="94" height="5" rx="2" />
          <rect className="lb-poster-bar" x={x + 10} y={y + 48} width="78" height="5" rx="2" />
        </g>
      ))}
      <path className="lb-poster-shell" d="M50 208H350L386 252Q390 262 378 262H22Q10 262 14 252Z" />
      <path className="lb-poster-card" d="M74 216H326L342 236H58ZM164 242H236L240 254H160Z" />
    </svg>
  );
}
