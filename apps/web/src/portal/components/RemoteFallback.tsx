import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import type { RemoteResult } from '../../lib/account';

type Failed = Exclude<RemoteResult<unknown>, { status: 'ready' }>;

export const NOT_AVAILABLE_TEXT = 'Em breve: este recurso ainda não foi liberado.';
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

/**
 * Section-level state for a non-ready remote.
 * `errorTitle` só vale para falha; sem ele, `title` serve aos dois casos.
 * Failure (error) → ErrorState with retry only when retryable.
 * Feature without backend (notAvailable) and empty → neutral EmptyState, no error tone.
 */
export function RemoteFallback({ remote, title, errorTitle, hint, onRetry }: { remote: Failed; title: string; errorTitle?: string; hint?: string; onRetry?: () => void }) {
  const message = [remoteMessage(remote), hint].filter(Boolean).join(' ');
  if (remote.status === 'error')
    return <ErrorState title={errorTitle ?? title} message={message} onRetry={onRetry && canRetry(remote) ? onRetry : undefined} />;
  return <EmptyState title={title} description={message} />;
}
