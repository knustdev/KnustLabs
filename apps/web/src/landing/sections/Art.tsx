// Decorative SVG art for the landing sections. Everything here is aria-hidden: no content depends on it.

const DOTS = Array.from({ length: 6 }, (_, row) => Array.from({ length: 14 }, (_, col) => ({ x: 12 + col * 22 + (row % 2) * 11, y: 12 + row * 22 })));
const NODES = [
  { x: 52, y: 40 }, { x: 150, y: 72 }, { x: 228, y: 34 }, { x: 276, y: 96 }, { x: 96, y: 108 }, { x: 188, y: 118 },
];
const LINKS: ReadonlyArray<readonly [number, number]> = [[0, 1], [1, 2], [1, 5], [2, 3], [4, 1], [4, 5]];

/** Abstract dot field with a few linked nodes (no map, no faces, no locations). */
export function DotField() {
  return (
    <svg className="lps-dotfield" viewBox="0 0 320 140" aria-hidden="true" focusable="false">
      {DOTS.flat().map((d, i) => <circle key={i} cx={d.x} cy={d.y} r="1.6" className="lps-dot" />)}
      {LINKS.map(([a, b]) => {
        const p = NODES[a], q = NODES[b];
        return p && q ? <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="lps-link" /> : null;
      })}
      {NODES.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="9" className="lps-node-halo" />
          <circle cx={n.x} cy={n.y} r="3.6" className="lps-node" />
        </g>
      ))}
    </svg>
  );
}

/** Technology illustrations for the three solution panels. */
export function SolutionArt({ index }: { index: number }) {
  return (
    <svg className="lps-sol-art" viewBox="0 0 240 160" aria-hidden="true" focusable="false">
      {index === 0 && (
        <g className="lps-art-stroke">
          <ellipse cx="120" cy="80" rx="82" ry="26" />
          <ellipse cx="120" cy="80" rx="82" ry="26" transform="rotate(60 120 80)" />
          <ellipse cx="120" cy="80" rx="82" ry="26" transform="rotate(-60 120 80)" />
          <circle cx="120" cy="80" r="14" className="lps-art-fill" />
          <circle cx="212" cy="64" r="4.5" className="lps-art-fill" />
          <circle cx="42" cy="104" r="4.5" className="lps-art-fill" />
          <circle cx="150" cy="30" r="4.5" className="lps-art-fill" />
        </g>
      )}
      {index === 1 && (
        <g className="lps-art-stroke">
          <path d="M30 120h50l20-60h40l20 40h50" />
          <path d="M30 60h40M170 60h40M120 120v22" />
          <circle cx="100" cy="60" r="5" className="lps-art-fill" />
          <circle cx="160" cy="100" r="5" className="lps-art-fill" />
          <rect x="106" y="132" width="28" height="10" rx="5" />
        </g>
      )}
      {index === 2 && (
        <g className="lps-art-stroke">
          <circle cx="120" cy="80" r="46" />
          <circle cx="120" cy="80" r="22" />
          <circle cx="120" cy="80" r="4" className="lps-art-fill" />
          <path d="M120 20v14M120 126v14M60 80H46M194 80h-14" />
          <circle cx="188" cy="44" r="4" className="lps-art-fill" />
          <circle cx="52" cy="116" r="4" className="lps-art-fill" />
        </g>
      )}
    </svg>
  );
}

const ARC_ANGLES = [-150, -120, -90, -60, -30];

/** Luminous semicircle with workflow nodes. Purely decorative; the statement is real text next to it. */
export function ArcDiagram({ nodes }: { nodes: readonly string[] }) {
  const cx = 400, cy = 330, r = 290;
  return (
    <svg className="lps-arc-svg" viewBox="0 0 800 360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lps-arc-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#690d19" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ff3445" />
          <stop offset="1" stopColor="#690d19" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="lps-arc-fill" cx="0.5" cy="1" r="0.8">
          <stop offset="0" stopColor="#e52232" stopOpacity="0.22" />
          <stop offset="1" stopColor="#e52232" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`} fill="url(#lps-arc-fill)" />
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="url(#lps-arc-grad)" strokeWidth="14" opacity="0.25" />
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="url(#lps-arc-grad)" strokeWidth="2.5" />
      {nodes.slice(0, ARC_ANGLES.length).map((label, i) => {
        const a = ((ARC_ANGLES[i] ?? -90) * Math.PI) / 180;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a) + 0;
        return (
          <g key={label} className="lps-arc-node">
            <circle cx={x} cy={y} r="20" className="lps-arc-halo" />
            <circle cx={x} cy={y} r="9" className="lps-arc-core" />
            <text x={x} y={y + 40} textAnchor="middle">{label}</text>
          </g>
        );
      })}
    </svg>
  );
}
