import { landPoints } from './globeMath';

const C = 200;
const R = 99;
const ORBITS = [
  { rx: 145, ry: 48, rot: -20, spark: 0.9 },
  { rx: 170, ry: 60, rot: 14, spark: 2.6 },
  { rx: 195, ry: 38, rot: -6, spark: 4.4 },
] as const;

const DOTS = (() => {
  const p = landPoints(420, R);
  const out: Array<{ x: number; y: number; o: number }> = [];
  for (let i = 0; i < p.length; i += 3) {
    // Tilt the sphere a little toward the viewer and keep the visible hemisphere only.
    const x = p[i]!;
    const y0 = p[i + 1]!;
    const z0 = p[i + 2]!;
    const t = 0.35;
    const y = y0 * Math.cos(t) - z0 * Math.sin(t);
    const z = y0 * Math.sin(t) + z0 * Math.cos(t);
    if (z > 0) out.push({ x: +(C + x).toFixed(1), y: +(C - y).toFixed(1), o: +(0.35 + 0.65 * (z / R)).toFixed(2) });
  }
  return out;
})();

/** Static, complete globe in SVG. Always rendered; fades out once the 3D scene runs. */
export function GlobeFallback({ hidden = false }: { hidden?: boolean }) {
  return (
    <svg
      className={hidden ? 'lp-globe-fallback is-hidden' : 'lp-globe-fallback'}
      viewBox="0 0 400 400"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="lp-gf-sphere" cx="38%" cy="34%" r="75%">
          <stop offset="0" stopColor="#1a0709" />
          <stop offset="0.6" stopColor="#050505" />
          <stop offset="1" stopColor="#000000" />
        </radialGradient>
        <radialGradient id="lp-gf-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0.5" stopColor="#E52232" stopOpacity="0.5" />
          <stop offset="0.62" stopColor="#690D19" stopOpacity="0.25" />
          <stop offset="1" stopColor="#E52232" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lp-gf-spark" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.3" stopColor="#FF3445" />
          <stop offset="1" stopColor="#FF3445" stopOpacity="0" />
        </radialGradient>
        <clipPath id="lp-gf-front" clipPathUnits="userSpaceOnUse">
          <rect x="0" y={C} width="400" height="200" />
        </clipPath>
      </defs>

      <circle cx={C} cy={C} r={C} fill="url(#lp-gf-halo)" />

      {ORBITS.map((o) => (
        <g key={`b${o.rx}`} transform={`rotate(${o.rot} ${C} ${C})`}>
          <ellipse cx={C} cy={C} rx={o.rx} ry={o.ry} fill="none" stroke="#690D19" strokeWidth="0.8" />
        </g>
      ))}

      <circle cx={C} cy={C} r={R} fill="url(#lp-gf-sphere)" />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#E52232" strokeOpacity="0.55" strokeWidth="1.2" />

      <g fill="none" stroke="#690D19" strokeOpacity="0.55" strokeWidth="0.5">
        {[-60, -30, 0, 30, 60].map((lat) => {
          const y = C - R * Math.sin((lat * Math.PI) / 180);
          const rx = R * Math.cos((lat * Math.PI) / 180);
          return <ellipse key={`p${lat}`} cx={C} cy={y} rx={rx} ry={rx * 0.18} />;
        })}
        {[0.35, 0.7].map((k) => (
          <ellipse key={`m${k}`} cx={C} cy={C} rx={R * k} ry={R} />
        ))}
        <line x1={C} y1={C - R} x2={C} y2={C + R} />
      </g>

      <g fill="#E52232">
        {DOTS.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="1.1" fillOpacity={d.o} />
        ))}
      </g>

      {ORBITS.map((o) => (
        <g key={`f${o.rx}`} transform={`rotate(${o.rot} ${C} ${C})`}>
          <ellipse
            cx={C}
            cy={C}
            rx={o.rx}
            ry={o.ry}
            fill="none"
            stroke="#FF3445"
            strokeOpacity="0.85"
            strokeWidth="1.2"
            clipPath="url(#lp-gf-front)"
          />
          <circle
            cx={C + o.rx * Math.cos(o.spark)}
            cy={C + o.ry * Math.sin(o.spark)}
            r="5"
            fill="url(#lp-gf-spark)"
          />
        </g>
      ))}
    </svg>
  );
}
