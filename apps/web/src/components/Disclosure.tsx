import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { rovingTarget } from './roving';

export interface DisclosureItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

export interface DisclosureProps {
  items: readonly DisclosureItem[];
  /** Ids open on first render. */
  defaultOpen?: readonly string[];
  /** Allow several panels open at once. Default: one at a time. */
  multiple?: boolean;
  /** Heading level of each trigger, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
}

/** Generic accordion. The FAQ-only Accordion.tsx stays as is for the landing. Buttons toggle with Enter/Space; arrows, Home and End move between triggers. */
export function Disclosure({ items, defaultOpen = [], multiple = false, headingLevel = 3 }: DisclosureProps) {
  const base = useId();
  const [open, setOpen] = useState<readonly string[]>(defaultOpen);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const Heading = `h${headingLevel}` as const;

  const toggle = (id: string) =>
    setOpen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : multiple ? [...cur, id] : [id]));

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = rovingTarget(e.key, index, items.length, false);
    if (target === null) return;
    e.preventDefault();
    triggers.current[target]?.focus();
  };

  return (
    <div className="ui-acc">
      {items.map((item, index) => {
        const isOpen = open.includes(item.id);
        const btnId = `${base}-btn-${item.id}`;
        const panelId = `${base}-panel-${item.id}`;
        return (
          <div key={item.id} className="ui-acc-item">
            <Heading className="ui-acc-heading">
              <button
                ref={(el) => {
                  triggers.current[index] = el;
                }}
                type="button"
                id={btnId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                onKeyDown={(e) => onKeyDown(e, index)}
                className="ui-acc-trigger"
              >
                <span>{item.title}</span>
                <span className="ui-acc-icon" aria-hidden="true" />
              </button>
            </Heading>
            <div id={panelId} role="region" aria-labelledby={btnId} inert={!isOpen} data-open={isOpen} className="ui-acc-panel">
              <div>
                <div className="ui-acc-body">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
