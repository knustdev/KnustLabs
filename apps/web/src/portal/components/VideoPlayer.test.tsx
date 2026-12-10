import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SPEEDS, VideoPlayer, clamp, formatTime, nextSpeed } from './VideoPlayer';

describe('pure helpers', () => {
  it('formatTime', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65.9)).toBe('1:05');
    expect(formatTime(3725)).toBe('1:02:05');
    expect(formatTime(Number.NaN)).toBe('0:00');
    expect(formatTime(-4)).toBe('0:00');
    expect(formatTime(Infinity)).toBe('0:00');
  });

  it('nextSpeed cycles through the list and resets unknown values', () => {
    expect(SPEEDS).toEqual([0.75, 1, 1.25, 1.5, 2]);
    expect(nextSpeed(1)).toBe(1.25);
    expect(nextSpeed(2)).toBe(0.75);
    expect(nextSpeed(3)).toBe(1);
  });

  it('clamp', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
    expect(clamp(Number.NaN, 0, 3)).toBe(0);
  });
});

describe('VideoPlayer markup', () => {
  it('renders without source as an unavailable state, no <video>', () => {
    const h = renderToStaticMarkup(<VideoPlayer title="Teste" />);
    expect(h).toContain('Vídeo ainda não disponível');
    expect(h).not.toContain('<video');
  });

  it('renders custom controls over a <video> without native controls', () => {
    const h = renderToStaticMarkup(<VideoPlayer title="Teste" src="/videos/a.mp4" captions="/videos/a.vtt" onNext={() => undefined} />);
    expect(h).toContain('<video');
    expect(h).not.toMatch(/<video[^>]*\scontrols/);
    expect(h).toContain('kind="captions"');
    expect(h).toContain('type="range"');
    expect(h).toContain('aria-label="Progresso do vídeo"');
    expect(h).toContain('aria-label="Volume"');
    expect(h).toContain('Velocidade');
    expect(h).toContain('0.75x');
    expect(h).toContain('aria-label="Legendas"');
    expect(h).toContain('aria-label="Tela cheia"');
    expect(h).toContain('Próximo vídeo');
    expect(h).toContain('Carregando vídeo');
    expect(h).not.toMatch(/\sstyle=/);
  });

  it('omits CC and next buttons when not provided', () => {
    const h = renderToStaticMarkup(<VideoPlayer title="Teste" src="/videos/a.mp4" />);
    expect(h).not.toContain('Legendas');
    expect(h).not.toContain('Próximo vídeo');
  });
});

describe('VideoPlayer.css', () => {
  it('uses design tokens only: no hex or rgb colors', () => {
    const css = readFileSync(resolve(__dirname, 'VideoPlayer.css'), 'utf8');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}|rgb\(/);
  });
});
