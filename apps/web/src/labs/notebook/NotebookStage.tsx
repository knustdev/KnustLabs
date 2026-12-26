import { useEffect, useRef, useState } from 'react';
import { MotionToggle } from '../../components/MotionToggle';
import { webglAvailable } from '../../lib/env';
import { isMotionPaused, subscribeMotion } from '../../lib/motion';
import type { NotebookScene } from './notebookScene';
import './notebook.css';

function whenIdle(cb: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(cb, { timeout: 600 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(cb, 200);
  return () => globalThis.clearTimeout(id);
}

/** Resolves once a running route transition is over, so loading three never competes with it. */
const transitionsDone = (): Promise<unknown> =>
  Promise.allSettled(
    document
      .getAnimations()
      .filter((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'))
      .map((a) => a.finished),
  );

/**
 * The hero notebook. The box is reserved by CSS; the WebGL scene loads after idle. The still image is only requested
 * when the scene cannot run.
 */
export function NotebookStage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'running' | 'failed'>('loading');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) {
      setStatus('failed');
      return;
    }
    const abort = new AbortController();
    let scene: NotebookScene | undefined;
    const fail = (): void => {
      if (abort.signal.aborted) return;
      abort.abort();
      scene?.dispose();
      scene = undefined;
      setStatus('failed');
    };
    const offMotion = subscribeMotion(() => scene?.setPaused(isMotionPaused()));
    const cancelIdle = whenIdle(() => {
      transitionsDone()
        .then(() => import('./notebookScene'))
        .then(({ createNotebookScene }) =>
          abort.signal.aborted ? undefined : createNotebookScene(host, { onFail: fail, signal: abort.signal }),
        )
        .then((created) => {
          if (!created) return;
          if (abort.signal.aborted) return created.dispose();
          scene = created;
          scene.setPaused(isMotionPaused());
          setStatus('running');
        })
        .catch(fail);
    });
    return () => {
      abort.abort();
      cancelIdle();
      offMotion();
      scene?.dispose();
    };
  }, []);

  return (
    <div className="lb-nb">
      <div className="lb-nb-stage" aria-hidden="true" data-running={status === 'running' || undefined} ref={hostRef}>
        {status === 'failed' && (
          <img className="lb-nb-still" src="/models/notebook-still.webp" alt="" width={1200} height={900} />
        )}
      </div>
      <div className="lb-nb-bar">{status === 'running' && <MotionToggle className="lb-nb-toggle" />}</div>
    </div>
  );
}
