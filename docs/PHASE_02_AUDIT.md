# Fase 02: auditoria

Data: 2026-12-07. Base: commit `29744fc` (Fase 01).

## Repositório
- Monorepo npm workspaces: `apps/web`, `apps/api`, `packages/shared`, `packages/validation`, `packages/ui`. `apps/admin` só na Fase 08.
- Web: React 19, Vite 8, Tailwind v4 (`@theme inline` em `apps/web/src/styles.css`), `react-router-dom` 7 instalado e não usado antes da Fase 02.
- Tokens: `packages/ui/src/tokens.css` (vinho #702C43, preto #171719, off-white #F5F2EF, prata #B7AEB0; tema escuro via `data-theme`; `prefers-reduced-motion` zera a duração).
- Tema: `apps/web/src/theme.ts` (`initialTheme`, `applyTheme`).
- Domínio: `packages/shared/src/subscription.ts` (estados e entitlement).
- API: Fastify com `/health`. Sem rotas de planos, auth ou checkout.
- Comandos raiz: `npm run build | typecheck | lint | test`, `npm run dev:web`. Não existe `npm run dev` na raiz.
- Vitest só roda `*.test.ts` (sem DOM). Sem Testing Library, jsdom nem Playwright.

## Ativos e conteúdo
- Sem logo, favicon, imagens ou fontes carregadas. Sem preços ou decisões comerciais documentadas.
- Sem rotas de área do cliente. Sem repositório git (criado na Fase 02).
- Conteúdo real do produto: pacote **Setup Knust** (8 agentes `knust-*`, 8 skills, regras e rubricas, roteador, segundo cérebro, ponte Codex/Claude Code, monitor de limites, instalador com backup e aceite de licença, cópia marcada por titular). Fonte: `TUTORIAL.md` do pacote.

## Reutilizado
Tokens, tema, Tailwind, `react-router-dom`, `packages/shared`.

## Lacunas tratadas
- Logo: wordmark tipográfico e favicon SVG provisório (monograma "K").
- Preços: catálogo único com `priceCents: null`.
- Políticas (dispositivos, cancelamento, suporte, atualizações, termos, privacidade): não definidas; a landing declara a pendência.
