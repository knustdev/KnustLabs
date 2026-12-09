# Redesign: log de implementação

Baseline: commit `b32f89c`. Plano: `REDESIGN_MASTERPLAN.md`. Gates: `REDESIGN_VALIDATION.md`.

Legenda: `pendente` | `em andamento` | `concluído` | `bloqueado`.

## Status por checkpoint

| CP | Entrega | Status | Commit | Observações |
|----|---------|--------|--------|-------------|
| CP0 | Manifesto (`docs/holo-manifest.sha256`) e quatro documentos de redesenho | em andamento | | |
| CP1 | `design/tokens.css`, `design/holo-protected.css`, `@theme` em `styles.css` | pendente | | Visual neutro |
| CP2 | Primitivos de UI | pendente | | |
| CP3 | Header, Footer, Login, Legal, NotFound, Checkout, CheckoutResult | pendente | | |
| CP4 | Landing | pendente | | Ids de seção, NAV e `#hero-visual` preservados |
| CP5 | Portal (`portal.css`, `components.css`) | pendente | | Lógica de `usePortalData` e `lib/` congelada |
| CP6 | Limpeza de CSS morto, Playwright, hash final | pendente | | |

## Log detalhado

### CP0: manifesto e documentação

- Status: em andamento.
- Feito: `docs/holo-manifest.sha256` gerado (36 arquivos, untracked no momento do baseline).
- Feito: `REDESIGN_MASTERPLAN.md`, `DESIGN_SYSTEM.md`, `REDESIGN_IMPLEMENTATION.md`, `REDESIGN_VALIDATION.md` criados em `docs/`.
- Pendente: revisão dos documentos pelo dono.
- Pendente: commit do CP0.
- Verificação do manifesto: ver `REDESIGN_VALIDATION.md`, seção 2.

### CP1: tokens e visual neutro

- Status: pendente.
- Escopo: `tokens.css`, `holo-protected.css` (cópia sem mudança das variáveis e classes do holograma), `@theme` em `styles.css`.
- Critério de saída: nenhuma mudança visual perceptível. Gate de CP1 verde.

### CP2: primitivos

- Status: pendente.
- Escopo: primitivos listados em `DESIGN_SYSTEM.md`, seção 7, com teste co-localizado.
- Atenção: `buttonClasses` mantém as classes exigidas pelos testes.

### CP3: páginas de apoio e checkout

- Status: pendente.
- Escopo: Header, Footer, Login, Legal, NotFound, Checkout, CheckoutResult.
- Atenção: `Header.browser.test` (texto "Ver planos"), `nav[aria-label=Principal]`, `#menu-mobile`.

### CP4: landing

- Status: pendente.
- Escopo: Landing.
- Preservar: ids de seção em `SECTION_STATE`, NAV em `content/landing.ts`, `#hero-visual`, `#conteudo`.

### CP5: portal do cliente

- Status: pendente.
- Escopo: `portal.css` e `components.css` migrados para tokens.
- Congelado: `usePortalData`, `lib/`.

### CP6: limpeza e validação final

- Status: pendente.
- Escopo: remover CSS morto e aliases `--k-*` sem uso; Playwright nas larguras de `REDESIGN_VALIDATION.md`; hash final do manifesto.

## Decisões

| Data | Decisão | Motivo |
|------|---------|--------|
| 2026-12-08 | Fonte do sistema, sem `@fontsource` nem CDN | CSP `default-src 'self'` |
| 2026-12-08 | Aliases `--k-*` mantidos até CP6 | Reduz risco de quebra entre checkpoints |
| 2026-12-08 | Área do holograma congelada por manifesto | Evitar regressão do holograma |
| 2026-12-09 | Dono aprovou mudança no holograma (olhar, blink, roll); novo baseline = commit desta feature | Holograma interativo; manifesto com 38 arquivos |

## Pendências abertas

- Nenhuma até o início do CP1.
