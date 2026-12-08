import { useState } from 'react';
import type { FaqItem } from '../content/landing';

export function Accordion({ items }: { items: readonly FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="k-glass k-hud divide-y divide-hairline rounded-[var(--k-radius-lg)]">
      {items.map((item) => {
        const open = openId === item.id;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={`faq-btn-${item.id}`}
                aria-expanded={open}
                aria-controls={`faq-panel-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left text-base font-medium text-fg transition-colors duration-[var(--k-duration)] hover:text-hud"
              >
                {item.question}
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-[var(--k-duration-slow)] ${open ? 'rotate-45 text-hud' : ''}`}
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </h3>
            <div
              id={`faq-panel-${item.id}`}
              role="region"
              aria-labelledby={`faq-btn-${item.id}`}
              data-open={open}
              className="k-acc"
            >
              <div>
                <p className="px-6 pb-6 text-muted">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
