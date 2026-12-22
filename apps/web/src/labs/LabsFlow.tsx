import { useEffect, useReducer, useState } from 'react';
import { FLOW_SECTION, FLOW_STEPS } from '../content/labs';
import { FLOW_INITIAL, FLOW_STEP_MS, flowReducer, isAdvancing } from './flow-state';

const pad = (n: number) => String(n).padStart(2, '0');

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function LabsFlow() {
  const s = FLOW_SECTION;
  const [state, dispatch] = useReducer(flowReducer, FLOW_INITIAL);
  const reduced = usePrefersReducedMotion();
  const advancing = isAdvancing(state, reduced);
  const step = FLOW_STEPS[state.index]!;

  useEffect(() => {
    if (!advancing) return;
    const t = setTimeout(() => dispatch({ type: 'tick', total: FLOW_STEPS.length }), FLOW_STEP_MS);
    return () => clearTimeout(t);
  }, [advancing, state.index]);

  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="fluxo-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="fluxo-titulo" className="lb-h2">{s.title}</h2>
        <div
          className="lb-flow"
          data-reveal
          data-running={advancing}
          onMouseEnter={() => dispatch({ type: 'hold', value: true })}
          onMouseLeave={() => dispatch({ type: 'hold', value: false })}
          onFocus={() => dispatch({ type: 'hold', value: true })}
          onBlur={() => dispatch({ type: 'hold', value: false })}
        >
          <div className="lb-flow-bar">
            <span className="lb-flow-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="lb-flow-name">Fluxo de documentos</span>
            {!reduced && (
              <button type="button" className="lb-flow-toggle" onClick={() => dispatch({ type: 'toggle' })} aria-pressed={state.paused}>
                {state.paused ? 'Retomar' : 'Pausar'}
              </button>
            )}
          </div>
          <div className="lb-flow-body">
            <ol className="lb-flow-steps" aria-label="Etapas do fluxo">
              {FLOW_STEPS.map((f, i) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className="lb-flow-step"
                    aria-current={i === state.index ? 'step' : undefined}
                    data-done={i < state.index}
                    onClick={() => dispatch({ type: 'select', index: i })}
                  >
                    <span className="lb-flow-num" aria-hidden="true">{pad(i + 1)}</span>
                    <span>{f.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="lb-flow-panel">
              {/* Live only while not auto-advancing, so ticks are not announced. */}
              <h3 className="lb-flow-title" aria-live={advancing ? 'off' : 'polite'} aria-atomic="true">{step.title}</h3>
              <ul key={step.id} className="lb-flow-lines">
                {step.lines.map((l, i) => (
                  <li key={l} data-active={i === step.lines.length - 1}>{l}</li>
                ))}
              </ul>
              <span key={`p-${state.index}`} className="lb-flow-progress" aria-hidden="true" />
            </div>
          </div>
        </div>
        <p className="lb-flow-note">{s.disclaimer}</p>
      </div>
    </section>
  );
}
