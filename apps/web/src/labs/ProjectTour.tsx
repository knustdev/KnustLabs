import { useEffect, useReducer, useRef, useState } from 'react';
import { SHOWCASE_UI, type Showcase, type Spot } from '../content/showcase';
import { useMotionPaused } from '../lib/motion';
import { FLOW_INITIAL, flowReducer, isAdvancing } from './flow-state';
import './ProjectTour.css';

/** Time on each screen, ms. */
export const TOUR_STEP_MS = 5000;
/** Keep in sync with the media query in ProjectTour.css. */
const PHONE = '(max-width: 56.25rem)';

/** Highlight drawn in image pixels, so it follows the picture at any size without inline styles. */
function Hotspot({ spot, width, height, variant }: { spot: Spot; width: number; height: number; variant: 'wide' | 'phone' }) {
  return (
    <svg className={`lb-tour-spot lb-tour-spot-${variant}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">
      <rect x={spot.x} y={spot.y} width={spot.width} height={spot.height} rx="10" />
    </svg>
  );
}

/** `embedded`: inside the home stage, below the fold and under a project heading. */
export function ProjectTour({ tour, embedded = false, lazy = embedded }: { tour: Showcase; embedded?: boolean; lazy?: boolean }) {
  const Heading = embedded ? 'h4' : 'h2';
  const t = SHOWCASE_UI;
  const total = tour.steps.length;
  const [state, dispatch] = useReducer(flowReducer, FLOW_INITIAL);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const motionPaused = useMotionPaused();
  const advancing = isAdvancing({ ...state, held: hovered || focused }, motionPaused) && visible;
  const step = tour.steps[state.index]!;
  // The first screen is painted as is (it can be the LCP); only swaps fade in.
  const swapped = useRef(false);
  if (state.index !== 0) swapped.current = true;

  // Advance only while the tour is on screen in a visible tab.
  useEffect(() => {
    let onScreen = false;
    const sync = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        // A batch can hold several crossings; only the last one is current.
        onScreen = entries.at(-1)!.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    observer.observe(stage.current!);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  useEffect(() => {
    if (!advancing) return;
    const timer = setTimeout(() => dispatch({ type: 'tick', total }), TOUR_STEP_MS);
    return () => clearTimeout(timer);
  }, [advancing, state.index, total]);

  // Only the current screen is in the DOM; the next one is fetched ahead.
  useEffect(() => {
    if (!visible) return;
    const next = tour.steps[(state.index + 1) % total]!;
    new Image().src = window.matchMedia(PHONE).matches ? next.mobileImage : next.image;
  }, [visible, state.index, total, tour]);

  /** A manual choice stops the automatic advance until the visitor resumes it. */
  const choose = (index: number) => {
    dispatch({ type: 'select', index: (index + total) % total });
    if (!state.paused) dispatch({ type: 'toggle' });
  };

  /** The step list sits below the screen on phones: bring the screen back when it is out of view. */
  const show = (index: number) => {
    choose(index);
    // Motion follows the page's own pause control only (see lib/alwaysMotion.test.ts).
    const smooth = !motionPaused;
    // 'nearest' leaves the page alone while the screen is fully visible.
    stage.current!.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  };

  const toggle = () => {
    // Resuming from the button must work while the pointer or the focus is still on it.
    if (state.paused) {
      setHovered(false);
      setFocused(false);
    }
    dispatch({ type: 'toggle' });
  };

  const first = state.index === 0;
  return (
    <div
      className="lb-tour"
      data-project={tour.slug}
      data-running={advancing}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
    >
      <Heading className="lb-h3">{t.heading}</Heading>
      <div className="lb-tour-window">
        <div className="lb-tour-bar">
          <span className="lb-tour-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="lb-tour-name">{tour.windowTitle}</span>
          <span className="lb-tour-badge">{tour.badge}</span>
        </div>
        <div ref={stage} className="lb-tour-stage">
          <div key={step.id} className="lb-tour-shot" data-swapped={swapped.current}>
            <picture>
              <source media={PHONE} srcSet={step.mobileImage} width={780} height={step.mobileHeight} />
              <img
                src={step.image}
                alt={step.alt}
                width={1440}
                height={900}
                loading={first && !lazy ? 'eager' : 'lazy'}
                fetchPriority={first && !lazy ? 'high' : 'auto'}
                decoding="async"
              />
            </picture>
            <Hotspot variant="wide" spot={step.spot} width={1440} height={900} />
            <Hotspot variant="phone" spot={step.mobileSpot} width={780} height={step.mobileHeight} />
          </div>
        </div>
      </div>
      <div className="lb-tour-controls">
        <button type="button" className="lb-tour-btn" onClick={() => choose(state.index - 1)}>{t.previous}</button>
        {!motionPaused && (
          <button type="button" className="lb-tour-btn lb-tour-toggle" onClick={toggle}>
            {state.paused ? t.resume : t.pause}
          </button>
        )}
        <button type="button" className="lb-tour-btn" onClick={() => choose(state.index + 1)}>{t.next}</button>
      </div>
      {/* Announced only while not advancing on its own, so ticks stay silent. */}
      <p className="sr-only" aria-live={advancing ? 'off' : 'polite'} aria-atomic="true">{step.title}</p>
      <ol className="lb-tour-steps" aria-label={t.steps}>
        {tour.steps.map((s, i) => (
          <li key={s.id}>
            <button type="button" className="lb-tour-step" aria-current={i === state.index ? 'step' : undefined} onClick={() => show(i)}>
              <span className="lb-tour-step-title">{s.title}</span>
              <span className="lb-tour-step-text">{s.caption}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
