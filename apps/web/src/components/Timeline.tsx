import { useEffect, useRef, useState } from 'react';
import type { Step } from '../content/landing';
import { highestLit } from '../lib/landingUtils';
import { StatusBadge } from './StatusBadge';

/**
 * Stepper vertical. A linha acende conforme os passos cruzam a metade superior da tela (IntersectionObserver,
 * sem listener de scroll). Cada passo expande/recolhe a descrição; um aberto por vez.
 */
export function Timeline({ steps }: { steps: readonly Step[] }) {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const [lit, setLit] = useState(() => steps.map(() => true));
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    setLit(steps.map(() => false));
    const flags = steps.map(() => false);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = items.current.indexOf(e.target as HTMLLIElement);
          if (i < 0) continue;
          // aceso quando o topo do passo já passou da linha de 60% da altura da tela (rootMargin) e não volta a apagar ao descer
          flags[i] = e.isIntersecting || e.boundingClientRect.top < (e.rootBounds?.bottom ?? 0);
        }
        setLit([...flags]);
      },
      { rootMargin: '0px 0px -40% 0px' },
    );
    for (const el of items.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, [steps]);

  const litIndex = highestLit(lit);
  return (
    <ol className="landing-timeline">
      {steps.map(({ title, description, status }, index) => {
        const open = openIndex === index;
        return (
          <li
            key={title}
            ref={(el) => {
              items.current[index] = el;
            }}
            data-lit={index <= litIndex}
            data-next-lit={index + 1 <= litIndex}
            data-open={open}
            data-glow
            className="landing-tl-step"
          >
            <span className="landing-tl-fill" aria-hidden="true" />
            <span className="landing-tl-node" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <div className="landing-tl-card">
              <h3>
                <button
                  type="button"
                  id={`step-btn-${index}`}
                  aria-expanded={open}
                  aria-controls={`step-panel-${index}`}
                  onClick={() => setOpenIndex(open ? null : index)}
                  className="landing-tl-trigger"
                >
                  <span>{title}</span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="landing-tl-chevron">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h3>
              <div
                id={`step-panel-${index}`}
                role="region"
                aria-labelledby={`step-btn-${index}`}
                inert={!open}
                data-open={open}
                className="k-acc"
              >
                <div>
                  <p className="landing-tl-text">{description}</p>
                </div>
              </div>
              <StatusBadge status={status} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
