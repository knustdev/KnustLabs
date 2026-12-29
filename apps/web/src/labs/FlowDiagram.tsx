import { useState } from 'react';
import { FLOW_DEMO, type Flow } from '../content/serviceDemos';
import './services.css';

/** Illustrative path of a piece of data between systems. Each part is a button, so keyboard and touch work alike. */
export function FlowDiagram({ flow = FLOW_DEMO }: { flow?: Flow }) {
  const [current, setCurrent] = useState(0);
  return (
    <div className="lb-diagram">
      <p className="lb-diagram-label">{flow.label}</p>
      <ol className="lb-diagram-path" aria-label={flow.group}>
        {flow.nodes.map((n, i) => (
          <li key={n.id} data-node={n.id} data-reached={i <= current}>
            <button type="button" className="lb-diagram-node" aria-pressed={i === current} onClick={() => setCurrent(i)}>
              {n.title}
            </button>
          </li>
        ))}
      </ol>
      {/* The texts share one grid cell, so picking a part never changes the height. */}
      <div className="lb-diagram-detail" aria-live="polite">
        {flow.nodes.map((n, i) => (
          <p key={n.id} data-active={i === current}>{n.text}</p>
        ))}
      </div>
    </div>
  );
}
