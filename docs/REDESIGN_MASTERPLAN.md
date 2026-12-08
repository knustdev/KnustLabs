# Redesign: masterplan

Status: CP0 em andamento. Baseline: commit `b32f89c` (`feat(web): customer portal /conta, password login and post-payment claim`).

## 1. Objetivo

Redesenhar o site e o portal do cliente do NotaScan com uma direção visual única, sem alterar comportamento, copy congelada, contratos de API ou a área protegida do holograma.

## 2. Direção: "Instrumento de calibração"

A página se comporta como bancada de medição:

- Grade fina de 12 colunas, largura máxima 80rem, margens `clamp(20px, 5vw, 64px)`, gutter 24px, unidade base 4px.
- Réguas e marcas de alinhamento como elementos estruturais.
- Índices de seção no formato `§02 / PRODUTO`.
- Rótulos de dado em fonte mono.
- Precisão vem de tipografia e alinhamento. Sem efeitos decorativos.
- Tema somente claro.

## 3. Escopo

Dentro do escopo:

- `apps/web/src/design/tokens.css` (novo): tokens de cor, tipo, espaço, raio, sombra, z-index, duração e easing.
- `apps/web/src/design/holo-protected.css` (novo): cópia sem mudança das variáveis e classes do holograma.
- Primitivos de UI em `apps/web`.
- Reescrita visual de Header, Footer, Login, Legal, NotFound, Checkout, CheckoutResult, Landing e portal do cliente.
- Limpeza de CSS morto e validação visual.

Fora do escopo (congelado):

- `apps/api`, `supabase`, `scripts`, `packages/ui`, `vercel.json`, `package-lock`.
- `apps/web/src/lib/*.ts`, incluindo `usePortalData` e a lógica do portal.
- Área protegida do holograma (ver seção 5).
- Copy de conteúdo: não alterar textos cobertos por testes.

## 4. Checkpoints

| CP | Entrega | Critério de saída |
|----|---------|-------------------|
| CP0 | Manifesto do holograma e os quatro documentos de redesenho | Manifesto gerado; `sha256sum -c` verde; docs revisados |
| CP1 | `tokens.css`, `holo-protected.css`, `@theme` em `styles.css` | Visual neutro: nenhuma mudança perceptível nas páginas |
| CP2 | Primitivos (ver `DESIGN_SYSTEM.md`) | Testes unitários e de componentes verdes |
| CP3 | Header, Footer, Login, Legal, NotFound, Checkout, CheckoutResult | Testes SSR e browser verdes; copy inalterada |
| CP4 | Landing | Ids de seção, NAV e `#hero-visual` preservados; testes verdes |
| CP5 | Portal (`portal.css`, `components.css` migrados para tokens) | Lógica de `usePortalData` e `lib/` inalterada |
| CP6 | Limpeza de CSS morto, Playwright nas seis larguras, hash final | Gates de `REDESIGN_VALIDATION.md` todos verdes |

Cada CP é um commit separado. Não avançar de CP com gate vermelho.

## 5. Área protegida do holograma

Itens congelados. Qualquer alteração exige aprovação explícita do dono.

- Manifesto: `docs/holo-manifest.sha256` (36 arquivos).
- Conteúdo protegido:
  - `apps/web/src/hologram/**`.
  - Componentes `HoloStage`, `HoloErrorBoundary`, `HoloFallback`, `StatusHud`, `SystemIntro`, `Hologram.css`.
  - Libs `faceStateStore`, `intro`, `activeSection`, `env` e seus testes.
  - Hooks `useFaceStateSync`, `useCursorGlow`.
  - `apps/web/public/models/head.glb`.
  - Dependências `three`.

Contratos que devem permanecer:

- Ids `#hero-visual` e `#conteudo`.
- Ids de seção listados em `SECTION_STATE`.
- `NAV` em `content/landing.ts`.
- Classes `.holo-canvas`, `.holo-poster`, `.k-chip*`, `.k-boot*`, `.k-layer`.
- Variáveis `--k-holo-*`, `--k-glow`, `--k-hud-text`, `--k-z-canvas`. Copiadas sem mudança para `design/holo-protected.css`.

## 6. Aliases legados

Os tokens `--k-*` atuais continuam como aliases até o CP6. Nenhum componente novo usa `--k-*` diretamente.

## 7. Riscos

| Risco | Mitigação |
|-------|-----------|
| Testes SSR checam texto e a copy está congelada | Não alterar textos. Mudança visual só em classes e estrutura não textual |
| `Header.browser.test` fixa o texto "Ver planos" | Manter o texto exato do CTA |
| Seletores fixos: `nav[aria-label=Principal]`, `#menu-mobile` | Preservar atributos e ids |
| Breakpoint 640 fixado em testes | Não mudar o breakpoint sem atualizar os testes |
| `csp.test` proíbe `<style>`, `dangerouslySetInnerHTML` e `setAttribute('style')` | Estilo somente via classes e arquivos CSS. CSP `default-src 'self'` |
| Fontes externas bloqueadas pela CSP | Fonte do sistema. Sem `@fontsource`, sem CDN |
| Contraste insuficiente em texto pequeno | Ver contraste em `DESIGN_SYSTEM.md` |
| Overflow em telas pequenas | Playwright em 360, 390, 768, 1024, 1440 e 1920 px |

## 8. Documentos relacionados

- `docs/DESIGN_SYSTEM.md`: tokens, tipografia, cor, primitivos e motion.
- `docs/REDESIGN_IMPLEMENTATION.md`: log por checkpoint.
- `docs/REDESIGN_VALIDATION.md`: baseline, verificação, tabelas de gate.
