import { Button } from '../../components/Button';
import type { RemoteResult } from '../../lib/account';
import { PortalState } from './PortalState';

type Failed = Exclude<RemoteResult<unknown>, { status: 'ready' }>;

export const NOT_AVAILABLE_TEXT = 'Recurso ainda não disponível';
export const RETRY_LABEL = 'Tentar novamente';

/** Plain-language message for a non-ready result, by error kind. */
export function remoteMessage(r: Failed): string {
  if (r.status === 'notAvailable') return NOT_AVAILABLE_TEXT;
  if (r.status === 'empty') return 'Nenhum dado para mostrar.';
  switch (r.kind) {
    case 'auth':
      return 'Sua sessão expirou. Entre novamente.';
    case 'forbidden':
      return 'Você não tem permissão para ver isto.';
    case 'network':
      return 'Sem conexão com o servidor. Verifique sua internet.';
    case 'timeout':
      return 'A consulta demorou demais.';
    case 'invalid_response':
      return 'O servidor enviou uma resposta inesperada.';
    case 'server':
      return r.httpStatus === 429 ? 'Muitas tentativas seguidas. Aguarde um pouco.' : 'O serviço está com problemas agora.';
  }
}

export const canRetry = (r: Failed): boolean => r.status === 'error' && r.retryable;

/** Section-level state for a failed or empty remote. Retry only when the error is retryable. */
export function RemoteFallback({ remote, title, hint, onRetry }: { remote: Failed; title: string; hint?: string; onRetry?: () => void }) {
  const variant = remote.status === 'error' ? 'error' : remote.status === 'empty' ? 'empty' : 'unavailable';
  return (
    <PortalState
      variant={variant}
      title={title}
      action={
        onRetry && canRetry(remote) ? (
          <Button variant="secondary" onClick={onRetry}>
            {RETRY_LABEL}
          </Button>
        ) : undefined
      }
    >
      <p>{remoteMessage(remote)}</p>
      {hint && <p>{hint}</p>}
    </PortalState>
  );
}
