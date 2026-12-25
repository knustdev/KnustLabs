const round = (n: number) => Math.round(n * 10) / 10;

/** Scattered particles on the left: deterministic, so SSR and client markup match. */
const PARTICLES = Array.from({ length: 70 }, (_, i) => ({
  cx: round(((i * 263) % 997) / 997 * 700 + 20),
  cy: round(((i * 419) % 991) / 991 * 860 + 20),
  r: round(1 + ((i * 7) % 5) * 0.7),
}));

const TRAILS = [
  'M1080 450C1240 380 1360 300 1600 220',
  'M1080 450C1240 470 1380 520 1600 610',
  'M1080 450C1200 560 1300 720 1600 760',
  'M1080 450C1250 430 1420 400 1600 330',
];

/**
 * Decorative stage for the Labs story. Core sits near 67% of the width (viewBox 1600 x 900).
 * Colors come from classes that read design tokens, so no inline style and no url(#id).
 */
export function FlowPoster() {
  return (
    <svg className="lb-poster" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {PARTICLES.map((p, i) => (
        <circle key={i} className="lb-poster-dot" cx={p.cx} cy={p.cy} r={p.r} />
      ))}
      {TRAILS.map((d) => (
        <path key={d} className="lb-poster-trail" d={d} />
      ))}
      <circle className="lb-poster-halo" cx="1080" cy="450" r="220" />
      <circle className="lb-poster-ring" cx="1080" cy="450" r="170" />
      <circle className="lb-poster-core" cx="1080" cy="450" r="130" />
      <circle className="lb-poster-heart" cx="1080" cy="450" r="46" />
    </svg>
  );
}
