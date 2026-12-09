import { useId } from 'react';
import '../pages/Assistant.css';

export type HoloState = 'idle' | 'listening' | 'thinking' | 'responding';

/** Independent assistant presence: pure SVG + CSS, transform/opacity only. Reflects real UI state, never audio. */
export function AssistantHolo({ state = 'idle', size = 'md' }: { state?: HoloState; size?: 'sm' | 'md' }) {
  const gid = `ah-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className={`ah ah-${size}`} data-state={state} role="img" aria-label={`Assistente IA, estado: ${LABEL[state]}`}>
      <svg viewBox="0 0 200 200" className="ah-svg" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={`${gid}-core`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" className="ah-stop-a" />
            <stop offset="100%" className="ah-stop-b" />
          </radialGradient>
          <linearGradient id={`${gid}-beam`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="ah-stop-c" />
            <stop offset="100%" className="ah-stop-d" />
          </linearGradient>
        </defs>
        <circle className="ah-halo" cx="100" cy="100" r="92" />
        <g className="ah-orbit ah-orbit-a">
          <circle className="ah-ring" cx="100" cy="100" r="84" />
          <circle className="ah-node" cx="100" cy="16" r="3" />
        </g>
        <g className="ah-orbit ah-orbit-b">
          <ellipse className="ah-ring ah-ring-thin" cx="100" cy="100" rx="70" ry="26" />
          <circle className="ah-node ah-node-soft" cx="170" cy="100" r="2.4" />
        </g>
        <path className="ah-beam" fill={`url(#${gid}-beam)`} d="M70 190 L82 128 H118 L130 190 Z" />
        <path className="ah-shoulders" d="M52 172 C56 140 78 126 100 126 C122 126 144 140 148 172" />
        <circle className="ah-head" cx="100" cy="88" r="34" fill={`url(#${gid}-core)`} />
        <path className="ah-visor" d="M80 88 C90 80 110 80 120 88" />
        <circle className="ah-pulse" cx="100" cy="88" r="34" />
        <g className="ah-dots">
          <circle cx="86" cy="104" r="2.2" />
          <circle cx="100" cy="104" r="2.2" />
          <circle cx="114" cy="104" r="2.2" />
        </g>
      </svg>
    </div>
  );
}

const LABEL: Record<HoloState, string> = {
  idle: 'em espera',
  listening: 'digitação em andamento',
  thinking: 'processando',
  responding: 'respondendo',
};
