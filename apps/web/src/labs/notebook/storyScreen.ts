/** Draws the notebook screen for each scene of the home story. Canvas 2d only, in a logical 512x320 space. */
import { STORY_NOTE, STORY_SCREEN } from '../../content/labsHome';

export interface ScreenPalette {
  bg: string;
  surface: string;
  raised: string;
  wine: string;
  coral: string;
  ink: string;
  muted: string;
  onWine: string;
}

export const SCREEN_FONT = '"Hanken Grotesk", "Segoe UI", system-ui, sans-serif';

export const SCREEN_SIZE = { width: 512, height: 320 } as const;

export interface StoryScreenState {
  scene: number;
  /** Progress inside the scene, 0 to 1. */
  k: number;
  /** How solved each row is, 0 to 1. In the hero: how far the newest card has slid in. */
  rows: number[];
  /** Hero only: how many cards have arrived, so the screen keeps changing while the page rests. */
  newest: number;
}

/** Seconds between two cards arriving in the hero, and how long one takes to slide in. */
const CARD_EVERY = 1.4;
const CARD_SLIDE = 0.35;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** `scene` 0 is the pending pile, which changes with `seconds`; 1 to 4 follow the slides and only change with `k`. */
export function storyScreenState(scene: number, k: number, seconds: number): StoryScreenState {
  if (scene === 0) {
    const newest = Math.floor(seconds / CARD_EVERY);
    return { scene, k, newest, rows: [ease(clamp01((seconds - newest * CARD_EVERY) / CARD_SLIDE))] };
  }
  // Chaos until 0.35, row after row, all done at 0.8.
  const rows = [0, 1, 2, 3].map((i) => ease(clamp01(((k - 0.35) / 0.45 - i * 0.15) / 0.55)));
  return { scene, k, newest: 0, rows };
}

export function drawStoryScreen(ctx: CanvasRenderingContext2D, state: StoryScreenState, palette: ScreenPalette): void {
  const { width: w, height: h } = SCREEN_SIZE;
  const { scene, k, rows, newest } = state;
  const entry = scene === 0 ? 1 : Math.min(1, k * 12);
  /** Sets the opacity on top of the scene entry fade. */
  const fade = (a: number) => (ctx.globalAlpha = entry * a);

  const box = (x: number, y: number, bw: number, bh: number, fill: string, r = 10) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, r);
    ctx.fill();
  };
  const font = (size: number, weight: number) => (ctx.font = `${weight} ${size}px ${SCREEN_FONT}`);
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'left') => {
    font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };
  const line = (color: string, width: number, ...points: [number, number][]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  /** Check mark centred on x,y; `s` is half its width. */
  const check = (x: number, y: number, s: number, color: string) =>
    line(color, s * 0.35, [x - s, y], [x - s * 0.3, y + s * 0.65], [x + s, y - s * 0.65]);
  /** Draws around the origin, moved to x,y and turned. */
  const turned = (x: number, y: number, angle: number, paint: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    paint();
    ctx.restore();
  };

  /** Hero: tasks keep arriving at the top and push the others down. */
  const pending = () => {
    const { cards } = STORY_SCREEN.pending;
    const tilts = [-0.035, 0.028, -0.018, 0.04, -0.03, 0.022];
    const slide = rows[0]!;
    // Bottom first, so each newer card lies over the older one; the sixth is on its way out.
    for (let j = 5; j >= 0; j--) {
      const alpha = j === 5 ? 1 - slide : 1;
      if (!alpha) continue;
      const i = (((newest - j) % cards.length) + cards.length) % cards.length;
      fade(alpha);
      turned(w / 2 + (i % 2 ? 9 : -9), 78 + (j - 1 + slide) * 46, tilts[i]!, () => {
        box(-200, -20, 400, 40, palette.raised);
        box(-200, -20, 7, 40, palette.wine, 3);
        text(cards[i]!, -174, 1, 22, palette.ink, 600);
      });
    }
  };

  /** A pile of crooked sheets to type in, which lines up as posted invoices. */
  const invoices = () => {
    const copy = STORY_SCREEN.invoices;
    const pile = [
      { x: 180, y: 134, a: -0.14 },
      { x: 322, y: 146, a: 0.11 },
      { x: 222, y: 196, a: 0.07 },
      { x: 300, y: 204, a: -0.09 },
    ];
    pile.forEach((from, i) => {
      const p = rows[i]!;
      const sw = mix(190, 472, p);
      const sh = mix(132, 48, p);
      fade(1);
      turned(mix(from.x, w / 2, p), mix(from.y, 84 + i * 56, p), from.a * (1 - p), () => {
        box(-sw / 2, -sh / 2, sw, sh, palette.raised);
        if (p < 1) {
          fade(1 - p);
          ctx.strokeStyle = palette.muted;
          ctx.lineWidth = 1;
          ctx.strokeRect(-sw / 2 + 0.5, -sh / 2 + 0.5, sw - 1, sh - 1);
          [0.7, 0.9, 0.55, 0.8].forEach((len, row) => box(-sw / 2 + 16, -sh / 2 + 22 + row * 24, (sw - 32) * len, 8, palette.muted, 4));
        }
        // The row text only shows once its sheet is mostly in place, so it is never read through another one.
        if (p > 0.5) {
          fade(p * 2 - 1);
          box(-sw / 2 + 12, -14, 28, 28, palette.wine, 14);
          check(-sw / 2 + 26, 0, 7, palette.onWine);
          text(copy.rows[i]!, -sw / 2 + 52, 1, 21, palette.ink, 600);
          text(copy.done, sw / 2 - 16, 1, 19, palette.coral, 700, 'right');
        }
      });
    });
    const left = 1 - rows[0]!;
    if (left > 0) {
      fade(left);
      turned(w / 2, 176, -0.05, () => {
        box(-72, -24, 144, 48, palette.wine, 24);
        text(copy.todo, 0, 1, 26, palette.onWine, 700, 'center');
      });
    }
  };

  /** Statement against system: the pairs are out of order, then each finds its line. */
  const bank = () => {
    const copy = STORY_SCREEN.bank;
    const shuffled = [2, 0, 3, 1];
    const rowY = (row: number) => 102 + row * 43;
    fade(1);
    text(copy.statement, 20, 70, 18, palette.muted, 700);
    text(copy.system, w - 20, 70, 18, palette.muted, 700, 'right');
    const at = copy.rows.map((_, i) => mix(rowY(shuffled.indexOf(i)), rowY(i), rows[i]!));
    copy.rows.forEach((_, i) => {
      const p = rows[i]!;
      if (p < 1) {
        fade(1 - p);
        ctx.setLineDash([6, 6]);
        line(palette.muted, 2, [196, rowY(i)], [316, at[i]!]);
        ctx.setLineDash([]);
      }
      if (p > 0) {
        fade(p);
        line(palette.wine, 4, [196, rowY(i)], [316, at[i]!]);
      }
    });
    copy.rows.forEach((name, i) => {
      fade(1);
      for (const [x, y] of [[20, rowY(i)], [316, at[i]!]] as const) {
        box(x, y - 18, 176, 36, palette.raised, 8);
        text(name, x + 14, y + 1, 19, palette.ink, 600);
      }
    });
    const solved = rows[3]!;
    if (solved < 1) {
      fade(1 - solved);
      text(copy.missing, w / 2, 272, 20, palette.muted, 700, 'center');
    }
    if (solved > 0) {
      fade(solved);
      text(copy.matched, w / 2, 272, 20, palette.coral, 700, 'center');
    }
  };

  /** Questions waiting on the left, then an answer under each. */
  const chat = () => {
    const copy = STORY_SCREEN.chat;
    const bubble = (value: string, x: number, y: number, fill: string, color: string, right: boolean) => {
      font(19, 600);
      const bw = ctx.measureText(value).width + 32;
      const left = right ? x - bw : x;
      box(left, y, bw, 33, fill, 16);
      text(value, left + 16, y + 17, 19, color, 600);
    };
    copy.questions.forEach((question, i) => {
      const p = rows[i]!;
      fade(1);
      bubble(question, 20, 59 + i * 76, palette.raised, palette.ink, false);
      if (p > 0) {
        fade(p);
        bubble(copy.answers[i]!, w - 20 + (1 - p) * 40, 96 + i * 76, palette.wine, palette.onWine, true);
      }
    });
  };

  /** A clean screen, then the mark that it now runs on its own. */
  const done = () => {
    const [mark, words] = [rows[0]!, rows[1]!];
    if (mark > 0) {
      fade(mark);
      turned(w / 2, 142, 0, () => {
        box(-52 * mark, -52 * mark, 104 * mark, 104 * mark, palette.wine, 52 * mark);
        check(0, 0, 24 * mark, palette.onWine);
      });
    }
    if (words > 0) {
      fade(words);
      text(STORY_SCREEN.done.message, w / 2, 238, 30, palette.ink, 700, 'center');
    }
  };

  const scenes = [
    [STORY_SCREEN.pending.title, pending],
    [STORY_SCREEN.invoices.title, invoices],
    [STORY_SCREEN.bank.title, bank],
    [STORY_SCREEN.chat.title, chat],
    [STORY_SCREEN.done.title, done],
  ] as const;
  const [title, paint] = scenes[scene]!;

  ctx.textBaseline = 'middle';
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);
  paint();
  // The bar goes on top, so a card sliding in comes from under it.
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, 46);
  box(20, 15, 16, 16, palette.wine, 8);
  fade(1);
  text(title, 48, 24, 24, palette.ink, 700);
  ctx.globalAlpha = 1;
  text(STORY_NOTE, w / 2, 302, 17, palette.muted, 500, 'center');
}
