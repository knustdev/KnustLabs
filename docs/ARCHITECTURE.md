# Arquitetura

- Frontend: React + Vite + TS + Tailwind v4. Tokens em `packages/ui/src/tokens.css`; tema via `data-theme` no `<html>`.
- Backend: Fastify (TS). Helmet, CORS restritivo por env, rate limit global, erros em formato único `{ error: { code, message } }`. Operações privilegiadas (service role, Stripe, Storage) só aqui.
- Dados: Supabase Postgres + Auth + RLS + Storage privado (Fase 03).
- Pagamentos: Stripe Checkout/Billing/Portal; webhooks assinados e idempotentes (Fase 05).
- Regra comercial: `packages/shared` mapeia status Stripe -> estado interno e decide entitlement. Falha fechada para status desconhecido; só `active`/`trialing` com período pago vigente liberam acesso.
- Env: validado por Zod em `packages/validation`; erros citam só nomes de variáveis.

## Decisões
- TypeScript 5.9 (não 7.x): typescript-eslint suporta `<6.1`.
- `apps/admin` adiado para Fase 08 para evitar app vazio.
- Sem CI hospedado por ora; gate = typecheck + lint + test + build locais.
