import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import './VideoPlayer.css';

export const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export const SEEK_STEP = 5;

export function clamp(n: number, min: number, max: number): number {
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** mm:ss, ou h:mm:ss a partir de 1 hora. Valores invalidos viram 0:00. */
export function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Proxima velocidade da lista (circular). Valor fora da lista volta a 1x. */
export function nextSpeed(current: number): number {
  const i = SPEEDS.indexOf(current as (typeof SPEEDS)[number]);
  if (i < 0) return 1;
  return SPEEDS[(i + 1) % SPEEDS.length]!;
}

const progressKey = (key: string) => `knust.portal.video.${key}`;

export function readVideoProgress(key: string): number {
  try {
    const n = Number(localStorage.getItem(progressKey(key)));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Grava o ponto atual so neste navegador (localStorage). */
export function saveVideoProgress(key: string, seconds: number): void {
  try {
    localStorage.setItem(progressKey(key), String(Math.floor(seconds)));
  } catch {
    // Storage blocked: progress lasts only for this visit.
  }
}

export interface VideoPlayerProps {
  title: string;
  src?: string;
  captions?: string;
  poster?: string;
  /** Ponto inicial em segundos. */
  startAt?: number;
  onNext?: () => void;
  onProgress?: (seconds: number, duration: number) => void;
}

type Status = 'loading' | 'ready' | 'error';

export function VideoPlayer({ title, src, captions, poster, startAt = 0, onNext, onProgress }: VideoPlayerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const [status, setStatus] = useState<Status>('loading');
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [cc, setCc] = useState(false);

  useEffect(() => {
    setStatus('loading');
    setPlaying(false);
  }, [src]);

  if (!src) {
    return (
      <section className="kp-video kp-video-empty" aria-label={title}>
        <p className="kp-video-msg">Vídeo ainda não disponível.</p>
      </section>
    );
  }

  const v = () => videoRef.current;
  const toggle = () => {
    const el = v();
    if (!el) return;
    if (el.paused) void el.play().catch(() => setStatus('error'));
    else el.pause();
  };
  const seek = (to: number) => {
    const el = v();
    if (!el) return;
    el.currentTime = clamp(to, 0, duration || el.duration || 0);
    setCurrent(el.currentTime);
  };
  const toggleMute = () => {
    const el = v();
    if (el) el.muted = !el.muted;
    setMuted((m) => !m);
  };
  const changeVolume = (n: number) => {
    const el = v();
    const next = clamp(n, 0, 1);
    if (el) {
      el.volume = next;
      el.muted = next === 0;
    }
    setVolume(next);
    setMuted(next === 0);
  };
  const changeRate = (n: number) => {
    const el = v();
    if (el) el.playbackRate = n;
    setRate(n);
  };
  const toggleCc = () => {
    const track = v()?.textTracks[0];
    if (!track) return;
    const on = track.mode !== 'showing';
    track.mode = on ? 'showing' : 'hidden';
    setCc(on);
  };
  const fullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void wrapRef.current?.requestFullscreen().catch(() => undefined);
    } catch {
      // Fullscreen unsupported or blocked: ignore.
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT') return;
    const key = e.key.toLowerCase();
    if (key === ' ' && tag === 'BUTTON') return; // o botao ja trata o espaco
    const el = v();
    if (key === ' ' || key === 'k') toggle();
    else if (key === 'arrowright') seek((el?.currentTime ?? 0) + SEEK_STEP);
    else if (key === 'arrowleft') seek((el?.currentTime ?? 0) - SEEK_STEP);
    else if (key === 'm') toggleMute();
    else if (key === 'f') fullscreen();
    else return;
    e.preventDefault();
  };

  const onTime = () => {
    const el = v();
    if (!el) return;
    setCurrent(el.currentTime);
    if (onProgress && Math.abs(el.currentTime - lastSaved.current) >= 5) {
      lastSaved.current = el.currentTime;
      onProgress(el.currentTime, el.duration);
    }
  };

  return (
    <div className="kp-video" ref={wrapRef} role="group" aria-label={`Player de vídeo: ${title}`} tabIndex={0} onKeyDown={onKey}>
      <p className="kp-video-title">{title}</p>
      <div className="kp-video-stage">
        <video
          ref={videoRef}
          className="kp-video-el"
          src={src}
          poster={poster}
          preload="metadata"
          playsInline
          onClick={toggle}
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            setDuration(el.duration);
            if (startAt > 0 && startAt < el.duration) el.currentTime = startAt;
            setStatus('ready');
          }}
          onCanPlay={() => setStatus('ready')}
          onWaiting={() => setStatus('loading')}
          onPlaying={() => setStatus('ready')}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={onTime}
          onError={() => setStatus('error')}
        >
          {captions ? <track kind="captions" src={captions} srcLang="pt-BR" label="Português" /> : null}
        </video>
        {status === 'loading' ? <p className="kp-video-overlay" role="status">Carregando vídeo...</p> : null}
        {status === 'error' ? <p className="kp-video-overlay kp-video-error" role="alert">Não foi possível carregar o vídeo</p> : null}
      </div>
      <div className="kp-video-bar">
        <button type="button" className="kp-video-btn ix-press" onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproduzir'}>
          {playing ? 'Pausar' : 'Reproduzir'}
        </button>
        <span className="kp-video-time" aria-hidden="true">
          {formatTime(current)} / {formatTime(duration)}
        </span>
        <input
          type="range"
          className="kp-video-seek"
          aria-label="Progresso do vídeo"
          aria-valuetext={`${formatTime(current)} de ${formatTime(duration)}`}
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(current, duration || 0)}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>
      <div className="kp-video-bar">
        <button type="button" className="kp-video-btn ix-press" onClick={toggleMute} aria-pressed={muted} aria-label="Mudo">
          {muted ? 'Som' : 'Mudo'}
        </button>
        <input
          type="range"
          className="kp-video-volume"
          aria-label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          onChange={(e) => changeVolume(Number(e.target.value))}
        />
        <label className="kp-video-rate">
          <span>Velocidade</span>
          <select value={rate} onChange={(e) => changeRate(Number(e.target.value))}>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>{s}x</option>
            ))}
          </select>
        </label>
        {captions ? (
          <button type="button" className="kp-video-btn ix-press" onClick={toggleCc} aria-pressed={cc} aria-label="Legendas">
            CC
          </button>
        ) : null}
        <button type="button" className="kp-video-btn ix-press" onClick={fullscreen} aria-label="Tela cheia">
          Tela cheia
        </button>
        {onNext ? (
          <button type="button" className="kp-video-btn ix-press" onClick={onNext}>
            Próximo vídeo
          </button>
        ) : null}
      </div>
      <p className="kp-video-hint">Atalhos: espaço ou K reproduz e pausa, setas avançam e voltam 5 s, M muda o som, F tela cheia.</p>
    </div>
  );
}
