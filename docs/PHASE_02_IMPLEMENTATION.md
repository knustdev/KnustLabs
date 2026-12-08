# Fase 02: implementação da landing

## Rotas
| Rota | Conteúdo |
|---|---|
| `/` | Landing: hero, produto, recursos, como funciona, planos, segurança, FAQ, CTA final |
| `/termos` | Aviso "em preparação" |
| `/privacidade` | Aviso "em preparação" |
| `*` | 404 |

Fallback SPA e headers de segurança (CSP, HSTS, nosniff, Referrer-Policy) em `apps/web/vercel.json`. Na Fase 05, liberar os domínios da Stripe na CSP.

## Arquivos criados
- `apps/web/src/content/landing.ts`: todo o texto e os estados `disponivel` / `planejado`.
- `apps/web/src/components/`: `Layout`, `Header`, `Footer`, `Wordmark`, `ThemeToggle`, `Accordion`, `PlanCards`, `StatusBadge`.
- `apps/web/src/pages/`: `Landing`, `Legal`, `NotFound`.
- `apps/web/public/favicon.svg` (provisório), `apps/web/vercel.json`.
- `packages/shared/src/plans.ts`: catálogo de planos, `planCheckoutState`, `formatPrice`.
- Testes: `packages/shared/src/plans.test.ts`, `apps/web/src/content/landing.test.ts`.
- `docs/PHASE_02_AUDIT.md`, `docs/PHASE_02_IMPLEMENTATION.md`.

## Arquivos alterados
`apps/web/index.html` (title, description, Open Graph, favicon, theme-color), `apps/web/src/main.tsx` (router), `apps/web/src/styles.css` (tokens do tema, scroll, skip link, animação), `packages/shared/src/index.ts`, `docs/IMPLEMENTATION_STATUS.md`, `docs/ARCHITECTURE.md`.

## Reutilizado
Tokens de `@knust/ui`, `theme.ts`, Tailwind, `react-router-dom`, `@knust/shared`. Nenhuma dependência nova.

## Decisões
- Planos em um único catálogo (`PLANS`). Preço e Stripe Price id `null` mantêm o checkout `unavailable`. O botão fica desabilitado ("Contratação em breve"). Nenhum pagamento simulado.
- Destaque do plano anual é só visual ("Cobrança anual"); sem desconto citado.
- Cada recurso, passo e item de segurança mostra "Disponível" ou "Em desenvolvimento".
- Sem botão de área do cliente (rota inexistente).
- Sem contato, CNPJ ou endereço no rodapé (não cadastrados).
- Títulos em serif de sistema; sem fonte web (sem requisição externa, sem salto de layout).
- Animações só sob `prefers-reduced-motion: no-preference`; scroll suave idem.

## Contrato para a Fase 03/05
`Plan` em `@knust/shared` é o contrato. A API passará a servir planos (preço, `stripePriceId`, benefícios, condições) e a landing troca a constante `PLANS` por um fetch. `planCheckoutState` decide se o botão vira "Contratar". A assinatura só vale com validação do backend (`hasActiveEntitlement`).

## Pendências comerciais
Preços e Stripe Price ids; condições da assinatura; política de dispositivos, cancelamento, reembolso, suporte e atualizações; termos de uso e privacidade; contato e dados da empresa; logo oficial; og:image; domínio (canonical e og:url).

## Dependências da Fase 03
Supabase (Auth, Postgres, RLS); endpoint de planos; área do cliente; Stripe Checkout, Billing e Customer Portal; licenciamento; download privado; testes de componente ou E2E (decisão: adiados, sem dependência nova na Fase 02).

## Revisão
sia-code-reviewer: aprovado com ressalvas; a11y (foco em âncoras, radiogroup com setas, foco do menu), textos e tipos corrigidos. sia-security-reviewer: risco baixo; hash malformado e headers corrigidos.

## A confirmar pelo dono antes de publicar
Afirmações sobre o pacote vêm do `TUTORIAL.md` (aceite de licença no instalador, cópia marcada por titular, comando `node instalar.mjs`, diretórios instalados). Conferir no pacote final.

## Resultado dos testes
Ver `docs/IMPLEMENTATION_STATUS.md`.
