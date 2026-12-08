export type CheckoutResult = { ok: true; url: string } | { ok: false; message: string };

const MESSAGES: Record<number, string> = {
  429: 'Muitas tentativas. Aguarde um instante e tente novamente.',
  503: 'A contratação está indisponível no momento. Tente novamente mais tarde.',
};
const GENERIC = 'Não foi possível iniciar o pagamento. Tente novamente em instantes.';

/** Friendly text only: server and network messages are never shown. */
export function checkoutErrorMessage(status: number | null): string {
  return (status !== null && MESSAGES[status]) || GENERIC;
}

function isHttpsUrl(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Creates a hosted Checkout session. The client sends only the plan id; the API owns price and URLs. */
export async function createCheckoutSession(
  plan: string,
  apiUrl: string = import.meta.env.VITE_API_URL ?? '',
  fetchImpl: typeof fetch = fetch,
): Promise<CheckoutResult> {
  try {
    const res = await fetchImpl(`${apiUrl.replace(/\/+$/, '')}/checkout/sessions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan }),
    });
    if (!res.ok) return { ok: false, message: checkoutErrorMessage(res.status) };
    const body = (await res.json()) as { url?: unknown };
    return isHttpsUrl(body.url) ? { ok: true, url: body.url } : { ok: false, message: GENERIC };
  } catch {
    return { ok: false, message: GENERIC };
  }
}
