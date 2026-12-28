import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AppLink } from '../../components/AppLink';
import { MotionToggle } from '../../components/MotionToggle';
import { STORY_CAROUSEL, STORY_CHAPTERS, STORY_LABELS, STORY_NOTE, STORY_TURN } from '../../content/labsHome';
import { useMotionPaused } from '../../lib/motion';
import { keyTarget, shouldRotate, SLIDE_MS, swipeStep, wrapIndex } from './carousel';

const SLIDES = [...STORY_CHAPTERS.map((c) => ({ id: c.id, title: c.title })), { id: 'virada', title: STORY_TURN.title }];
const TOTAL = SLIDES.length;

const arrow = (path: string) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The three chapters and the closing turn, one slide at a time. It advances by itself until someone takes over. */
export function LabsCarousel({ index, onChange }: { index: number; onChange: (index: number) => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<number | undefined>(undefined);
  const paused = useMotionPaused();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [inView, setInView] = useState(false);
  const rotating = shouldRotate({ paused, hovered, focused, dragging, hidden, inView });

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    let io: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => setInView(entries[entries.length - 1]!.isIntersecting), { threshold: 0.25 });
      io.observe(rootRef.current!);
    } else setInView(true);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => onChange(wrapIndex(index + 1, TOTAL)), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [rotating, index, onChange]);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = keyTarget(e.key, index, TOTAL);
    if (next === null || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    // The focused link goes inert with its slide: keep the focus on the carousel.
    if (trackRef.current?.contains(document.activeElement)) rootRef.current?.focus();
    onChange(next);
  };

  /** Fingers only: with a mouse, dragging selects text and the arrows are there. */
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    dragFrom.current = e.clientX;
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragFrom.current !== undefined) trackRef.current?.style.setProperty('--drag', `${e.clientX - dragFrom.current}px`);
  };
  const endDrag = (e: PointerEvent) => {
    const from = dragFrom.current;
    if (from === undefined) return;
    dragFrom.current = undefined;
    setDragging(false);
    trackRef.current?.style.removeProperty('--drag');
    // A cancelled pointer is the page taking the gesture over to scroll.
    const step = e.type === 'pointerup' ? swipeStep(e.clientX - from, e.currentTarget.clientWidth) : 0;
    if (step) onChange(wrapIndex(index + step, TOTAL));
  };

  const slideProps = (i: number) => ({
    className: 'lb-slide',
    role: 'group',
    id: `historia-${SLIDES[i]!.id}`,
    'aria-roledescription': 'slide',
    'aria-label': `${i + 1} de ${TOTAL}`,
    inert: i !== index,
  });

  return (
    <section
      ref={rootRef}
      className="lb-carousel"
      aria-roledescription="carrossel"
      aria-label={STORY_CAROUSEL.label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      // Keyboard focus only: a tap or a click on an arrow must not stop the slides for good.
      onFocus={(e) => e.target.matches(':focus-visible') && setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
    >
      <div className="lb-slides" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <div className="lb-track" ref={trackRef} data-index={index} data-dragging={dragging || undefined} aria-live={rotating ? 'off' : 'polite'}>
          {STORY_CHAPTERS.map((c, i) => (
            <div {...slideProps(i)} key={c.id}>
              <div className="lb-slide-head">
                <p className="lb-eyebrow">{c.eyebrow}</p>
                <h2 className="lb-h2">{c.title}</h2>
                <p className="lb-scene-note">{STORY_NOTE}</p>
              </div>
              <div className="lb-before">
                <p className="lb-block-label">{STORY_LABELS.before}</p>
                <p>{c.before}</p>
              </div>
              <div className="lb-after">
                <p className="lb-block-label">{STORY_LABELS.after}</p>
                <p>{c.after}</p>
              </div>
            </div>
          ))}
          <div {...slideProps(STORY_CHAPTERS.length)}>
            <div className="lb-slide-head">
              <h2 className="lb-h2">{STORY_TURN.title}</h2>
            </div>
            <p className="lb-lede">{STORY_TURN.text}</p>
            <div className="lb-slide-cta">
              <AppLink to={STORY_TURN.cta.to} className="lb-btn lb-btn-primary lb-btn-big">{STORY_TURN.cta.label}</AppLink>
            </div>
          </div>
        </div>
      </div>
      <div className="lb-carousel-bar">
        <button type="button" className="lb-arrow" aria-label={STORY_CAROUSEL.previous} onClick={() => onChange(wrapIndex(index - 1, TOTAL))}>
          {arrow('M15 6l-6 6 6 6')}
        </button>
        <div className="lb-dots">
          {SLIDES.map((s, i) => (
            <button type="button" key={s.id} className="lb-dot" aria-label={`${i + 1} de ${TOTAL}: ${s.title}`} aria-current={i === index || undefined} onClick={() => onChange(i)} />
          ))}
        </div>
        <button type="button" className="lb-arrow" data-carousel-next aria-label={STORY_CAROUSEL.next} onClick={() => onChange(wrapIndex(index + 1, TOTAL))}>
          {arrow('M9 6l6 6-6 6')}
        </button>
        <MotionToggle className="lb-carousel-pause" />
      </div>
    </section>
  );
}
