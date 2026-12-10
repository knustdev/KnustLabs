import { describe, expect, it, vi } from 'vitest';
import { getActiveSection, setActiveSection, subscribeActiveSection } from './activeSection';

describe('activeSection store', () => {
  it('notifies subscribers only when the id changes', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeActiveSection(listener);

    setActiveSection('produto');
    setActiveSection('produto');
    expect(getActiveSection()).toBe('produto');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    setActiveSection('faq');
    expect(listener).toHaveBeenCalledTimes(1);
    setActiveSection(null);
  });
});
