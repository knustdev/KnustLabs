import type { ReactNode } from 'react';
import { Button } from './Button';

export interface ErrorStateProps {
  title: ReactNode;
  message: ReactNode;
  /** When set, shows the "Tentar novamente" button. */
  onRetry?: () => void;
}

/** Failure block for a loaded section. role="alert" announces it; the retry button only appears with onRetry. */
export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="ui-error-state">
      <p className="ui-error-title">{title}</p>
      <p className="ui-error-text">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="md" onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
