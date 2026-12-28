import { useState } from 'react';
import { WEB_PREVIEW } from '../content/serviceDemos';
import './services.css';

/** Captures of this site, switched by the visitor. Both stay in the DOM so the swap answers at once. */
export function WebPreview() {
  const [view, setView] = useState<string>(WEB_PREVIEW.views[0].id);
  return (
    <div className="lb-web">
      <div className="lb-media lb-web-stage">
        {WEB_PREVIEW.views.map((v) => (
          <img
            key={v.id}
            className={`lb-web-shot lb-web-${v.id}`}
            data-active={v.id === view}
            src={v.image}
            alt={v.alt}
            width={v.width}
            height={v.height}
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
      <div className="lb-seg" role="group" aria-label={WEB_PREVIEW.group}>
        {WEB_PREVIEW.views.map((v) => (
          <button key={v.id} type="button" className="lb-seg-btn" aria-pressed={v.id === view} onClick={() => setView(v.id)}>
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
