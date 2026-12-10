import type { HTMLAttributes, ReactNode } from 'react';

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';

const PREFIX: Record<NoticeTone, string> = {
  info: 'Informação',
  success: 'Sucesso',
  warning: 'Atenção',
  error: 'Erro',
};

export interface NoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: NoticeTone;
  title?: ReactNode;
}

/** Inline notice. Errors use role="alert"; the rest use role="status". A hidden prefix names the tone for screen readers. */
export function Notice({ tone = 'info', title, className, children, ...rest }: NoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      {...rest}
      className={['ui-notice', `ui-notice--${tone}`, className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{PREFIX[tone]}: </span>
      {title && <p className="ui-notice-title">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
