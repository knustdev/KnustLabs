# Knust AI Setup

Produto comercial da Knust Labs. Monorepo npm workspaces.

## Requisitos
Node >= 22, npm >= 10.

## Uso local
```
npm install
cp .env.example .env   # preencha valores localmente; nunca versione
npm run dev:api        # http://localhost:3001/health
npm run dev:web        # http://localhost:5173
npm run typecheck && npm run lint && npm test && npm run build
```

## Estrutura
- `apps/web` — site comercial (landing em `/`, `/termos`, `/privacidade`) e, no futuro, área do cliente (React, Vite, Tailwind v4)
- `apps/api` — API REST (Fastify)
- `apps/admin` — painel admin (Fase 08)
- `packages/shared` — tipos e regras de domínio (estados de assinatura, entitlement)
- `packages/validation` — schemas Zod (env, contratos)
- `packages/ui` — design tokens (`tokens.css`)
- `supabase/` — migrations, functions, testes
- `docs/` — documentação; estado em `docs/IMPLEMENTATION_STATUS.md`
