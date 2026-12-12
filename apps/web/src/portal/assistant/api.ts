/**
 * Client for the PROPOSED assistant contract (backend does not exist yet):
 *   POST /me/assistant/messages  { conversationId?, message } -> { conversationId, reply, sources: [{ title, to }], handoff? }
 *   GET  /me/assistant/conversations -> { items: [...] }
 * 404/501 = 'notAvailable' (contract not shipped); other non-OK/network/malformed = 'unavailable'. Never fabricates a reply.
 */
const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export interface AssistantSource { title: string; to: string }
export interface AssistantReply { conversationId: string; reply: string; sources: AssistantSource[]; handoff: boolean }
export type SendResult = { ok: true; data: AssistantReply } | { ok: false; reason: 'unauthorized' | 'unavailable' | 'notAvailable' };

/** Only in-app paths are accepted as links (blocks javascript:, external and protocol-relative urls). */
const isInternal = (to: unknown): to is string => typeof to === 'string' && /^\/(?!\/)/.test(to);

function parseReply(j: unknown): AssistantReply | null {
  if (!j || typeof j !== 'object') return null;
  const o = j as Record<string, unknown>;
  if (typeof o.conversationId !== 'string' || typeof o.reply !== 'string' || !o.reply.trim()) return null;
  const sources = Array.isArray(o.sources)
    ? o.sources.flatMap((s): AssistantSource[] => {
        const x = s as { title?: unknown; to?: unknown } | null;
        return x && typeof x.title === 'string' && isInternal(x.to) ? [{ title: x.title, to: x.to }] : [];
      })
    : [];
  return { conversationId: o.conversationId, reply: o.reply, sources, handoff: o.handoff === true };
}

export async function sendAssistantMessage(
  token: string,
  input: { conversationId?: string; message: string },
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const res = await fetchImpl(`${API}/me/assistant/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (res.status === 401) return { ok: false, reason: 'unauthorized' };
    if (res.status === 404 || res.status === 501) return { ok: false, reason: 'notAvailable' };
    if (!res.ok) return { ok: false, reason: 'unavailable' };
    const data = parseReply(await res.json());
    return data ? { ok: true, data } : { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export interface ConversationSummary { id: string; updatedAt?: string }

export async function fetchAssistantConversations(
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ConversationSummary[] | 'unauthorized' | 'notAvailable' | null> {
  try {
    const res = await fetchImpl(`${API}/me/assistant/conversations`, { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) return 'unauthorized';
    if (res.status === 404 || res.status === 501) return 'notAvailable';
    if (!res.ok) return null;
    const v = ((await res.json()) as { items?: unknown } | null)?.items;
    return Array.isArray(v) ? (v as ConversationSummary[]) : null;
  } catch {
    return null;
  }
}
