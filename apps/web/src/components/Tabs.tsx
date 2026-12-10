import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { rovingTarget } from './roving';

export interface TabItem {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

export interface TabsProps {
  tabs: readonly TabItem[];
  /** Accessible name of the tab list. */
  label: string;
  defaultId?: string;
}

/** Tabs with automatic activation: arrows, Home and End move focus and select. Only the selected tab is in the tab order. */
export function Tabs({ tabs, label, defaultId }: TabsProps) {
  const base = useId();
  const [selected, setSelected] = useState(defaultId && tabs.some((t) => t.id === defaultId) ? defaultId : tabs[0]?.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = rovingTarget(e.key, index, tabs.length, true);
    if (target === null) return;
    e.preventDefault();
    setSelected(tabs[target]?.id);
    refs.current[target]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label={label} className="ui-tablist">
        {tabs.map((t, i) => {
          const isSel = t.id === selected;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={isSel}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={isSel ? 0 : -1}
              onClick={() => setSelected(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="ui-tab"
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={t.id !== selected}
          tabIndex={0}
          className="ui-tabpanel"
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
