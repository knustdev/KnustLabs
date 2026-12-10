import { useEffect, useRef, useState } from 'react';
import type { Step } from '../content/landing';
import { highestLit } from '../lib/landingUtils';
import { StatusBadge } from './StatusBadge';
import { Heading } from './Typography';

/**
 * Etapas com linha de progresso. A linha acende conforme os passos cruzam a metade superior da tela
 * (IntersectionObserver, sem listener de scroll). Vertical no mobile, horizontal a partir de 1024px.
 */
export function Timeline({ steps }: { steps: readonly Step[] }) {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const [lit, setLit] = useState(() => steps.map(() => true));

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
    <ol className="lp-steps">
      {steps.map(({ title, description, status }, index) => (
        <li
          key={title}
          ref={(el) => {
            items.current[index] = el;
          }}
          data-lit={index <= litIndex}
          data-next-lit={index + 1 <= litIndex}
          className="lp-step"
        >
          <span className="lp-step-track" aria-hidden="true">
            <span className="lp-step-fill" />
          </span>
          <span className="lp-step-node" aria-hidden="true" />
          <span className="lp-mono" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <Heading level={3} size="md">{title}</Heading>
          <p>{description}</p>
          <StatusBadge status={status} />
        </li>
      ))}
    </ol>
  );
}
