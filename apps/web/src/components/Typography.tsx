import { createElement } from 'react';
import type { AnchorHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function Eyebrow({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p {...rest} className={cx('ui-eyebrow', className)} />;
}

export type HeadingLevel = 1 | 2 | 3 | 4;
export type HeadingSize = 'display' | 'xl' | 'lg' | 'md' | 'sm';

const DEFAULT_SIZE: Record<HeadingLevel, HeadingSize> = { 1: 'xl', 2: 'lg', 3: 'md', 4: 'sm' };

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  level: HeadingLevel;
  /** Visual size, independent of the outline level. */
  size?: HeadingSize;
}

export function Heading({ level, size, className, ...rest }: HeadingProps) {
  return createElement(`h${level}`, { ...rest, className: cx('ui-h', `ui-h--${size ?? DEFAULT_SIZE[level]}`, className) });
}

interface TextLinkBase extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  children: ReactNode;
}
export type TextLinkProps =
  | (TextLinkBase & { to: string; href?: never })
  | (TextLinkBase & { href: string; to?: never });

/** Text link with a ruler underline. `to` uses the router, `href` is a plain anchor (external hrefs open safely in a new tab). */
export function TextLink({ to, href, className, ...rest }: TextLinkProps) {
  const cls = cx('ui-link', className);
  if (to !== undefined) return <Link {...rest} to={to} className={cls} />;
  const external = /^https?:\/\//i.test(href ?? '');
  return (
    <a
      {...rest}
      href={href}
      className={cls}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    />
  );
}
