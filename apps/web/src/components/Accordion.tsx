import { useState } from 'react';
import type { FaqItem } from '../content/landing';

export function Accordion({ items }: { items: readonly FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="kn-faq">
      {items.map((item, index) => {
        const open = openId === item.id;
        return (
          <div key={item.id} data-open={open}>
            <h3>
              <button
                type="button"
                id={`faq-btn-${item.id}`}
                aria-expanded={open}
                aria-controls={`faq-panel-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
                className="kn-faq-trigger"
              >
                <span className="kn-faq-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="kn-faq-q">{item.question}</span>
                <span className="kn-faq-icon" aria-hidden="true"><i /><i /></span>
              </button>
            </h3>
            <div
              id={`faq-panel-${item.id}`}
              role="region"
              aria-labelledby={`faq-btn-${item.id}`}
              aria-hidden={!open || undefined}
              inert={!open}
              data-open={open}
              className="k-acc"
            >
              <div>
                <p className="kn-faq-answer">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
