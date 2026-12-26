/** Draws the notebook screen: the agents at work. Canvas 2d only, in a logical 1024x640 or 512x320 space. */
import { AGENT_SCREEN } from '../../content/labs';
import type { AgentsState, AgentView } from './agentsState';

export interface ScreenPalette {
  bg: string;
  surface: string;
  raised: string;
  wine: string;
  coral: string;
  ink: string;
  muted: string;
}

export const SCREEN_FONT = '"Hanken Grotesk", "Segoe UI", system-ui, sans-serif';

export interface ScreenOptions {
  compact: boolean;
  palette: ScreenPalette;
}

export const screenSize = (compact: boolean) => (compact ? { width: 512, height: 320 } : { width: 1024, height: 640 });

export function drawAgentScreen(ctx: CanvasRenderingContext2D, state: AgentsState, { compact, palette }: ScreenOptions): void {
  const { width: w, height: h } = screenSize(compact);
  // Sizes below are written for the 1024 layout; the compact one keeps text large relative to its width.
  const u = compact ? 0.8 : 1;
  const pad = compact ? 14 : 24;
  const bar = compact ? 46 : 72;

  const box = (x: number, y: number, bw: number, bh: number, fill: string, r = 14 * u) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, r);
    ctx.fill();
  };
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'left') => {
    ctx.font = `${weight} ${size}px ${SCREEN_FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, bar);
  dot(pad + 8 * u, bar / 2, 9 * u * (1 + 0.5 * state.pulse), palette.coral);
  text(AGENT_SCREEN.title, pad + 32 * u, bar / 2, 30 * u, palette.ink, 600);
  if (!compact) text(AGENT_SCREEN.label, w - pad, bar / 2, 24, palette.muted, 500, 'right');

  const cols = compact ? 1 : 2;
  const rows = Math.ceil(state.agents.length / cols);
  const gap = compact ? 12 : 20;
  const footer = compact ? 30 : 0;
  const cardW = (w - pad * 2 - gap * (cols - 1)) / cols;
  const cardH = (h - bar - pad * 2 - gap * (rows - 1) - footer) / rows;
  const at = (i: number) => ({ x: pad + (i % cols) * (cardW + gap), y: bar + pad + Math.floor(i / cols) * (cardH + gap) });

  const card = (agent: AgentView, i: number) => {
    const { x, y } = at(i);
    const inner = cardW - 48 * u;
    const left = x + 24 * u;
    box(x, y, cardW, cardH, palette.raised);
    box(x, y, 6 * u, cardH, agent.done ? palette.coral : palette.wine, 3 * u);
    const top = y + (compact ? 22 : 34);
    text(agent.name, left, top, 34 * u, palette.ink, 700);
    const status = agent.done ? AGENT_SCREEN.done : AGENT_SCREEN.working;
    const statusColor = agent.done ? palette.coral : palette.muted;
    // Compact: beside the name, because the travelling task crosses the right hand column of the cards.
    ctx.font = `700 ${34 * u}px ${SCREEN_FONT}`;
    if (compact) text(status, left + ctx.measureText(agent.name).width + 10, top, 23 * u, statusColor, 600);
    else text(status, x + cardW - 24 * u, top, 23 * u, statusColor, 600, 'right');
    text(agent.task, left, y + (compact ? 51 : 76), compact ? 22 : 27, palette.coral, 600);
    if (compact) {
      text(agent.steps[Math.min(agent.step, agent.steps.length - 1)]!, left, y + 77, 20, palette.muted);
    } else {
      agent.steps.forEach((step, s) => {
        const sy = y + 118 + s * 33;
        const reached = s <= agent.step;
        dot(left + 7, sy, 6, s < agent.step ? palette.coral : reached ? palette.ink : palette.surface);
        text(step, left + 26, sy, 23, reached ? palette.ink : palette.muted);
      });
    }
    const by = y + cardH - (compact ? 10 : 16);
    box(left, by, inner, 7 * u, palette.surface, 3 * u);
    box(left, by, Math.max(7 * u, inner * agent.progress), 7 * u, palette.coral, 3 * u);
  };
  state.agents.forEach(card);
  if (compact) text(AGENT_SCREEN.label, w / 2, h - 21, 19, palette.muted, 500, 'center');

  // The delivered task travelling to the next agent.
  const chipSize = (compact ? 20 : 22) * u;
  ctx.font = `600 ${chipSize}px ${SCREEN_FONT}`;
  for (const hand of state.handoffs) {
    const a = at(hand.from);
    const b = at(hand.to);
    const k = hand.k * hand.k * (3 - 2 * hand.k);
    const chipW = ctx.measureText(hand.task).width + (compact ? 28 : 48) * u;
    const cx = a.x + (b.x - a.x) * k + cardW - chipW / 2 - 24 * u;
    const cy = a.y + (b.y - a.y) * k + (compact ? 51 : 76) - Math.sin(Math.PI * k) * 28 * u;
    ctx.globalAlpha = Math.min(1, hand.k * 6, (1 - hand.k) * 6);
    box(cx - chipW / 2, cy - 21 * u, chipW, 42 * u, palette.wine, 21 * u);
    text(hand.task, cx, cy, chipSize, palette.ink, 600, 'center');
    ctx.globalAlpha = 1;
  }
}
