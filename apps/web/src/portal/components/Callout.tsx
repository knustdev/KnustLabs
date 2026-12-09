import type { HTMLAttributes, ReactNode } from 'react';
import './surfaces.css';

export type CalloutTone = 'info' | 'notice' | 'alert' | 'instruction' | 'tip' | 'technical' | 'help';

const SURFACE: Record<CalloutTone, string> = {
  info: 'status',
  notice: 'notice',
  alert: 'alert',
  instruction: 'instruction',
  tip: 'tip',
  technical: 'technical',
  help: 'help',
};
const ICON: Record<CalloutTone, string> = { info: 'i', notice: '!', alert: '!', instruction: '#', tip: '*', technical: '>', help: '?' };
const PREFIX: Record<CalloutTone, string> = {
  info: 'Informação',
  notice: 'Aviso',
  alert: 'Alerta',
  instruction: 'Instrução',
  tip: 'Dica',
  technical: 'Detalhe técnico',
  help: 'Ajuda',
};

export interface CalloutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: CalloutTone;
  title?: ReactNode;
  icon?: ReactNode;
}

/** Same ARIA contract as the global Notice: alert -> role="alert"; info/notice -> role="status"; other tones are static. */
export function Callout({ tone = 'info', title, icon, className, children, ...rest }: CalloutProps) {
  const role = tone === 'alert' ? 'alert' : tone === 'notice' || tone === 'info' ? 'status' : undefined;
  return (
    <div role={role} {...rest} className={['kp-surface', `kp-surface--${SURFACE[tone]}`, 'kp-callout', className].filter(Boolean).join(' ')}>
      <span className="kp-callout-icon" aria-hidden="true">{icon ?? ICON[tone]}</span>
      <div className="kp-callout-body">
        <span className="sr-only">{PREFIX[tone]}: </span>
        {title && <p className="kp-callout-title">{title}</p>}
        {children}
      </div>
    </div>
  );
}
