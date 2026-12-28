# Arquitetura

- Frontend: React + Vite + TS + Tailwind v4. Tokens em `packages/ui/src/tokens.css`; tema via `data-theme` no `<html>`.
- Backend: Fastify (TS). Helmet, CORS restritivo por env, rate limit global, erros em formato único `{ error: { code, message } }`. Operações privilegiadas (service role, Stripe, Storage) só aqui.
- Dados: Supabase Postgres + Auth + RLS + Storage privado (Fase 03).
- Pagamentos: Stripe Checkout/Billing/Portal; webhooks assinados e idempotentes (Fase 05).
- Regra comercial: `packages/shared` mapeia status Stripe -> estado interno e decide entitlement. Falha fechada para status desconhecido; só `active`/`trialing` com período pago vigente liberam acesso.
- Home Knust Labs (empresa de serviços): `/`, `/servicos/:slug`, `/projetos/:slug`, `/contato`, `/termos`, `/privacidade`, `/cancelamento`, `/reembolso` (layout `LabsLayout`, texto em `apps/web/src/content/labs.ts`; sem link nem redirecionamento para `/setup`).
- Landing do Setup (Fase 02): rota `/setup` em `apps/web` (react-router). Texto em `apps/web/src/content/landing.ts`. Catálogo de planos em `packages/shared/src/plans.ts`; checkout só fica `ready` com preço e Stripe Price id. `apps/web/vercel.json` define rewrite SPA e headers de segurança.
- Leads: `POST /leads` (formulário público) grava em `public.leads` e avisa o dono por e-mail com outbox e retry. Ver `docs/LEADS.md`.
- Env: validado por Zod em `packages/validation`; erros citam só nomes de variáveis.

## Decisões
- TypeScript 5.9 (não 7.x): typescript-eslint suporta `<6.1`.
- `apps/admin` adiado para Fase 08 para evitar app vazio.
- Sem CI hospedado por ora; gate = typecheck + lint + test + build locais.
