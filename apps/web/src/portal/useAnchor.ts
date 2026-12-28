import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Scrolls to the section holding `#id` when the current hash names it. */
export function scrollToAnchor(id: string, hash: string, doc: Document): void {
  if (hash !== `#${id}`) return;
  const el = doc.getElementById(id);
  (el?.closest('section') ?? el)?.scrollIntoView({ block: 'start' });
}

/**
 * <ScrollRestoration /> only finds anchors that exist at navigation time; portal sections appear after a fetch,
 * so each one scrolls itself when it mounts. Back/forward keeps the restored position.
 */
export function useAnchor(id: string | undefined): void {
  const { hash, key } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (id && (type !== 'POP' || key === 'default')) scrollToAnchor(id, hash, document);
  }, [id, hash, key, type]);
}
