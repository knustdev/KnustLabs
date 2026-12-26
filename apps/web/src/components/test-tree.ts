import { isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';

type AnyElement = ReactElement<{ children?: ReactNode } & Record<string, unknown>>;

/** Collects elements in a rendered tree (test helper: calls components as plain functions, no DOM needed). */
export function findElements(node: ReactNode, match: (el: AnyElement) => boolean): AnyElement[] {
  if (Array.isArray(node)) return node.flatMap((n) => findElements(n, match));
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];
  const el = node as AnyElement;
  const own = match(el) ? [el] : [];
  return [...own, ...findElements(el.props.children, match)];
}
