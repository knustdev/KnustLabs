# Implementation Status

Atualizado: 2026-12-08

## Fase atual
FASE 02 — Landing comercial: **implementada e validada por typecheck, lint, testes e build**. Pendente: conferência visual (desktop, tablet, mobile) no navegador pelo dono; nenhuma ferramenta de navegador esteve disponível na sessão. Próxima: FASE 03 — Backend e banco.
FASE 02.1 — Landing imersiva: **implementada, validação visual parcial**. No Edge headless com emulação, o cabeçalho foi verificado em 390, 639, 640, 641 e 1440 px; Planos e FAQ renderizaram em 1440 px com movimento normal e reduzido. A causa das capturas pretas anteriores não foi confirmada. Ainda faltam validações visuais em navegador interativo e GPU real. Checklist manual em `docs/PHASE_02_1_IMPLEMENTATION.md`.

Landing v3 (2026-12-08): layout de todas as seções refeito (problema, produto com contadores e pacote, demonstração em abas, timeline, planos com destaque, segurança em grade, FAQ numerado, CTA). Detalhes e medições em `docs/PHASE_02_1_DESIGN_SYSTEM.md` ("Layout das seções"). Capturas `*-v3*.png` em `.qa-redesign/`. Não commitado; navegador real e GPU real ainda pendentes.

O teste de regressão do cabeçalho usa Edge/Chromium e é opt-in: no PowerShell, `$env:KNUST_BROWSER_TEST='1'; npm.cmd test -- apps/web/src/components/Header.browser.test.ts`. `EDGE_PATH` pode apontar para outro executável Chromium. O teste cria build, preview e perfil temporários próprios. As capturas desta investigação estão em `.qa-browser-fEebtz/` na cópia local; foram feitas no servidor de desenvolvimento já existente, com Edge headless e SwiftShader, e não validam dispositivo físico. As imagens do cabeçalho usam movimento reduzido e exibem o poster SVG; as de Planos e FAQ incluem movimento normal e reduzido.

## Auditoria

**Redesign corretivo da landing (2026-12-08).** Paleta preto, branco e vinho (sem rosa). Rosto 3D a partir de `apps/web/public/models/head.glb` (Human Base Meshes v1.4.1, Blender Studio, Dan Ulrich, CC0, modificado; ver `docs/ASSETS.md`; crédito de cortesia no rodapé): pele com pré-passada de profundidade, olhos procedurais atrás de janela recortada, partículas por `MeshSurfaceSampler`, orçamento 6000/3000/1200, chunks lazy. Seção Recursos em grade de 6 cards com altura igual. `#913246` não é usado como texto (2,61:1 sobre `#090909`). Detalhes, arquivos e medições em `docs/PHASE_02_1_IMPLEMENTATION.md` e `docs/PHASE_02_1_DESIGN_SYSTEM.md`.

QA visual (Edge headless, SwiftShader): sem overflow horizontal em 390, 640, 768, 1024, 1440 e 1920 px, nem em 1440 claro e com movimento reduzido; 0 elementos rosados por `getComputedStyle`; 0 erros de console. Validação: typecheck, lint e build passaram; testes 112 passaram, 7 pulados (opt-in de navegador). Capturas em `.qa-redesign/` (sufixo `v2`).

Limitações: FPS e tiers não medidos em GPU real; modelo careca, sem sobrancelhas nem cabelo, olhos procedurais sobre a esclera; rosto abaixo da dobra em 640 e 768 px; interação e dispositivo físico não validados. Alterações do redesign ainda não commitadas.

## Auditoria inicial
- Repositório `D:\Knust Labs` estava vazio; sem git, sem integrações existentes.
- Sem variáveis SUPABASE/STRIPE/VERCEL no ambiente; sem CLIs supabase/stripe/vercel/gh.
- Node 26, npm 11.

## Entregue na Fase 01
Monorepo, tsconfig strict, ESLint, Vitest, design tokens (claro/escuro), API Fastify base (`/health`), web shell com troca de tema, regras de domínio de assinatura, validação de env, README, ARCHITECTURE.

## Testes (2026-12-07)
Fase 01: typecheck OK · lint OK · test 10/10 · build OK (api, web).
Fase 02: typecheck OK · lint OK · test 22/22 · build OK; rotas `/`, `/termos`, `/privacidade` e 404 respondem 200 no `vite preview`; `npm audit` do web sem vulnerabilidades. Revisão de código e de segurança feitas; achados aplicados. Não executado: navegação real, responsividade e console do navegador.

## Fases
| Fase | Estado |
|---|---|
| 01 Fundação | concluída |
| 02 Frontend comercial | implementada; validação visual pendente |
| 02.1 Landing imersiva | redesign corretivo implementado; QA visual headless feito; GPU real e dispositivo físico pendentes (ver `PHASE_02_1_IMPLEMENTATION.md`) |
| 03 Backend e banco | pendente |
| 04 Área do cliente | pendente |
| 05 Stripe | backend commitado (`67a6396`); front integrado: cards/modal chamam `POST {VITE_API_URL}/checkout/sessions`, planos mensal R$ 69,90, anual R$ 700,00 e vitalício R$ 170,00 (teste), páginas `/checkout/sucesso` (sem liberar acesso) e `/checkout/cancelado`. Pendente: CSP `connect-src` para a origem da API em `apps/web/vercel.json`, `.env` do servidor, webhook, conta Stripe ativa |
| 06 Licenciamento | pendente |
| 07 Distribuição | pendente |
| 08 Administração | pendente |
| 09 Segurança e qualidade | pendente |
| 10 Lançamento | pendente |

## Dependências externas (precisam do dono)
- Projeto Supabase: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- Stripe (modo teste): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
- `LICENSE_HASH_PEPPER` (>=16 chars, gerar localmente).
- Valores reais dos planos (configuráveis no admin).
- Texto/licença dos componentes de terceiros a distribuir.

## Problemas conhecidos
- Aviso npm: esbuild postinstall sem allowScripts (inofensivo; avaliar `npm install-scripts approve`).
- Repositório Git local existente; sem remoto configurado.

## Próximas tarefas
Fase 03: endpoint de planos na API (substitui `PLANS` em `packages/shared/src/plans.ts`), Supabase, RLS. Ver `docs/PHASE_02_IMPLEMENTATION.md` para dependências e pendências comerciais.

## Critérios de aceite da Fase 01
Build/lint/typecheck/test verdes; sem segredos no repo; tokens com tema claro/escuro; docs presentes.
