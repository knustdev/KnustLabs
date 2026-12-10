# Phase 02.1 — Implementation

Histórico da fase 02.1. As fatias S0 a S10 abaixo descrevem a primeira implementação (holograma procedural em pontos); a seção "Redesign corretivo" no fim descreve o estado atual (paleta vinho, Recursos em grade, rosto GLB). Capturas em `.qa-redesign/`.

## Baseline
Medido antes de qualquer mudança da fase 02.1 (branch `feat/phase-02-1-immersive`, a partir de `feat/phase-02-landing`).
Validação: `npm run typecheck`, `npm run lint`, `npm run test` (5 arquivos, 22 testes) e `npm run build` passaram.
| Arquivo | Tamanho bruto | gzip (Vite) | gzip (`gzip -9`) |
| --- | --- | --- | --- |
| `apps/web/dist/assets/index-wYVha-iA.js` | 336.95 kB | 105.19 kB | 103.89 kB |
| `apps/web/dist/assets/index-CnyMNAPF.css` | 22.40 kB | 5.19 kB | 5.17 kB |
Fonte: saída de `vite build` (gzip do Vite) e `gzip -9` sobre os bytes em `apps/web/dist/assets`.

## Fatias

Numeração segue a ordem do git log da branch. S0 é o baseline.

| Fatia | SHA | Conteúdo |
| --- | --- | --- |
| S0 | `1771bb5` | Baseline da fase 02.1 (este arquivo, medição inicial) |
| S1 | `41f9883` | Tema escuro padrão e tokens holográficos |
| S2 | `7c3e0fe` | Primitivos Button e Modal |
| S3 | `9fb6ad1` | Sistema de scroll (progresso, reveal, seção ativa) |
| S4 | `06bdf12` | Núcleo puro do holograma (pontos, qualidade, estado) |
| S5 | `a06a4fe` | Renderer holográfico (three, GLSL) |
| S6 | `045ccef` | Header, footer e redesenho das seções |
| S7 | `2487a4d` | Modal de detalhes do plano e FAQ animado |
| S8 | `89fa2ae` | Palco do holograma, fallback SVG, HUD e intro |
| S9 | `cca972c` | Headers de preview com CSP e hardening; remove override de precisão do shader |
| Pós-S9 | `6de8b8a` | Correção do header em largura de tablet |
| S10 | (este commit) | Documentação da fase: design system e implementação |

S10 é o commit que traz esta documentação. Não há commit de feature com esse número no histórico.

## Arquitetura

- Render 3D com `three` puro (0.187.0, com `@types/three` 0.187.0). Shaders GLSL em `apps/web/src/hologram/shaders.ts`.
- Lógica pura separada do render, com testes (`apps/web/src/hologram/*.test.ts`).
- Medições da primeira versão (superadas pelo redesign; valores atuais em "Redesign corretivo"): chunk `HoloFace` 538.12 kB bruto, 134.22 kB gzip; bundle principal 355.23 kB bruto, 111.40 kB gzip; CSS 33.88 kB bruto, 7.77 kB gzip.
- Headers de segurança ficam em `apps/web/vercel.json`. `vite.config.ts` lê esse arquivo e aplica os mesmos headers no `vite preview`.

## Decisões

- Sem React Three Fiber. Three puro reduz camadas e deixa o render sob controle direto.
- Sem GSAP. Animações são CSS (transições, `@keyframes`, `animation-timeline: view()`) e `requestAnimationFrame` onde preciso.
- Canvas fixo; o rosto só renderiza com a caixa do hero visível (`hero` ou `paused`). O modo `ambient` foi removido no redesign.
- Tema escuro é o padrão. Tema claro conferido em 1440 px no redesign corretivo.
- `theme-init.js` é arquivo externo, não script inline. Motivo: a CSP proíbe script inline.
- `<dialog>` nativo para o modal (foco, Esc, backdrop e `aria-modal` vêm do navegador).
- `preview.headers` lê `vercel.json`, para o preview testar os mesmos headers da produção.

Itens fora da lista pedida, registrados aqui por transparência de escopo:

- `preview.headers` em `vite.config.ts` (acima): não estava na lista de entrega.
- `chunkSizeWarningLimit: 800` no build: o chunk lazy `HoloFace`, que inclui `three` (538 kB bruto), supera o aviso padrão de 500 kB. O limite apenas silencia o aviso e não altera o bundle; o chunk é carregado após idle, fora do bundle principal.
- Tema escuro como padrão, ignorando `prefers-color-scheme`: decisão de identidade visual; só a escolha salva do usuário muda o tema.
- Inter foi removida da pilha `--k-font-sans` em `packages/ui/src/tokens.css` no commit `41f9883`. Ela não era carregada como web font e só era usada quando instalada localmente.

## Dependências

- `three` 0.187.0 (runtime, lazy).
- `@types/three` 0.187.0 (dev).
- Nenhuma outra dependência nova. O redesign corretivo também não adicionou dependências (`MeshSurfaceSampler` e `GLTFLoader` vêm dos exemplos do `three` já instalado).

## Bugs corrigidos

- S9: o shader do holograma tinha override de precisão no fragment shader que falhava ao linkar (divergência de precisão em `uHover`). O override foi removido.
- Pós-S9: header quebrava linha e espremia o logo em 768–1023 px. Nav e menu mobile passaram para `lg`. Sufixo "AI Setup" fica em `sm`.

## Validação

Executada no SHA da correção do header (`6de8b8a`):

- `npm run typecheck` → passou.
- `npm run lint` → passou.
- `npm run test` → 21 arquivos, 94 testes, passou.
- `npm run build` → passou (bundle e chunk HoloFace acima).
- `npm audit` em `apps/web` → 0 vulnerabilidades.
- Edge headless com SwiftShader (execução anterior ao S10, não repetida nesta fase): WebGL renderiza o holograma; 0 erros de CSP e WebGL no console.

## Limitações

- Header em 834 px e 1024/1100 px: ajuste aplicado, não confirmado em tela.
- Performance medida só em SwiftShader. GPU real não medida. FPS e tiers são alvos de configuração.
- LCP não medido.

## Redesign corretivo (rosto GLB, paleta vinho, Recursos em grade)

Estado atual. Não commitado (árvore de trabalho da branch `feat/phase-02-1-immersive`).

### Mudanças

- Paleta: preto, branco `#F5F3F0` e vinho (`#721C2D`, `#913246`, `#4B101D`). Sem rosa, ciano ou azul. Regras de contraste em `PHASE_02_1_DESIGN_SYSTEM.md` (`#913246` não serve como texto; vinho não é texto sobre preto).
- Rosto: modelo 3D `apps/web/public/models/head.glb` (Human Base Meshes v1.4.1, Blender Studio, Dan Ulrich, CC0, modificado; objeto `GEO-body_male_realistic`, 674 KB, ~24 mil vértices; origem, licença e pipeline em `docs/ASSETS.md`; crédito de cortesia no rodapé). Substitui o rosto procedural anterior.
- Renderização: pele com pré-passada de profundidade; olhos procedurais atrás de janela recortada na pele (piscada pela altura da janela); partículas amostradas por `MeshSurfaceSampler`; orçamento de partículas 6000/3000/1200 (high/medium/low); chunks lazy `HoloFace`, `facePoints` e `headModel`.
- Seção Recursos: grade de 6 cards (1/2/3 colunas), mesma altura por linha.
- Fatia F6 (QA visual): `exposure` por tier, enquadramento maior abaixo de 640 px, `min-height` do hero visual de 14rem para 17rem, `uLight` no tema claro, cor inicial das partículas, `max-width` do h1 (18ch abaixo de 56rem, 13ch acima) e teto de 6.7rem na fonte (no 1920 o título quebrava em 5 linhas).

### Arquivos (principais)

- `apps/web/src/hologram/`: `HoloFace.ts`, `headModel.ts` (novo), `facePoints.ts`, `faceState.ts`, `holoMath.ts`, `layout.ts`, `quality.ts`, `shaders.ts` e testes (`facePoints`, `holoMath`, `layout`, `quality`).
- `apps/web/src/components/`: `HoloStage.tsx`, `HoloFallback.tsx`, `SystemIntro.tsx`, `Header.tsx`, `Footer.tsx`, `Accordion.tsx`, `Button.tsx`, `Modal.tsx`, `PlanCards.tsx`, `Reveal.tsx`, `Wordmark.tsx`, `ExploreSetup.tsx` (novo), `Hologram.css` (novo), `commercial-redesign.css` (novo), testes `ExploreSetup.test.ts` e `Header.browser.test.ts` (novos).
- `apps/web/src/`: `landing-redesign.css` (novo), `styles.css`, `pages/*`, `content/landing.ts` (+ teste), `hooks/useActiveSection.ts`, `lib/headAsset.test.ts` (novo).
- `apps/web/public/`: `models/head.glb` (novo), `favicon.svg`; `apps/web/index.html`; `packages/ui/src/tokens.css`.
- Docs: `docs/ASSETS.md` (novo), este arquivo, `PHASE_02_1_DESIGN_SYSTEM.md`, `IMPLEMENTATION_STATUS.md`.

### Medições de build (2026-12-08)

| Arquivo | Bruto | gzip (Vite) |
| --- | --- | --- |
| `index-*.js` (principal) | 360,21 kB | 113,28 kB |
| `HoloFace-*.js` (lazy) | 370,78 kB | 90,16 kB |
| `facePoints-*.js` (lazy) | 220,71 kB | 58,39 kB |
| `headModel-*.js` (lazy) | 47,31 kB | 14,01 kB |
| `index-*.css` | 49,40 kB | 10,95 kB |
| `head.glb` (asset) | 125.020 B | não medido |

### Validação (2026-12-08)

- `npm run typecheck` → passou.
- `npm run lint` → passou.
- `npm test` → 23 arquivos passaram, 1 pulado; 112 testes passaram, 7 pulados (o teste de navegador do header é opt-in, `KNUST_BROWSER_TEST=1`).
- `npm run build` → passou.
- QA no Edge headless (SwiftShader), `vite preview` na 4173, encerrado ao fim. Script de captura fora do repo.

Overflow horizontal (`documentElement.scrollWidth <= innerWidth`, após rolar a página inteira):

| Largura | scrollWidth | Resultado |
| --- | --- | --- |
| 390 | 390 | ok |
| 640 | 640 | ok |
| 768 | 753 | ok (barra de rolagem de 15 px) |
| 1024 | 1009 | ok (idem) |
| 1440 | 1425 | ok (idem) |
| 1920 | 1905 | ok (idem) |
| 1440 claro | 1425 | ok |
| 1440 movimento reduzido | 1425 | ok |

Outras verificações: 0 elementos rosados por `getComputedStyle` em todas as larguras; 0 erros e avisos de console; cards de Recursos com altura igual por linha e sem texto cortado em 390, 640, 768, 1024, 1440 e 1920.

### Capturas (`.qa-redesign/`, sufixo `v2`)

`hero-{390,640,768,1024,1440,1920}-v2.png`, `recursos-*-v2.png`, `planos-*-v2.png`, `faq-*-v2.png` (primeira pergunta aberta), `landing-1440-v2.png`, `landing-390-v2.png`, `rosto-390-v2.png` (rosto no tier low), e para 1440: `*-v2-claro.png` (tema claro) e `*-v2-reduced.png` (movimento reduzido, pôster SVG).

### Antes e depois do ajuste F6

- Mobile 390 (tier low): a cabeça tinha cerca de 190 px de altura, escura e esparsa. Agora ocupa a caixa (cerca de 230 px) e está visivelmente mais clara. Sem custo extra de draw (uniform e fator de escala).
- Tema claro: o rosto aparecia em rosa/framboesa; agora é vinho.

### Limitações (honestas)

- FPS e tiers não medidos em GPU real; só SwiftShader. LCP não medido.
- O modelo é careca e sem sobrancelhas nem cabelo; olhos são procedurais sobre a esclera do modelo.
- Em 640 e 768 px o rosto fica abaixo da dobra (layout empilhado).
- Tema escuro: cerca de 1% a 1,5% dos pixels do rosto são claros e saturados (brilho branco e acúmulo aditivo). A mediana é vinho. A checagem de cor rosada via DOM não alcança o canvas; para o canvas foi feita amostragem de pixels das capturas.
- A cor inicial das partículas foi ajustada, mas o efeito medido nos pixels foi desprezível; a cor do rosto no escuro vem sobretudo da pele (`#913246` de rim).
- As capturas de página inteira não compõem o canvas fixo (hero vazio e viewport repetida no fim). Use as capturas de viewport (`hero-*`, `rosto-*`).
- Interação real (mouse, toque, GPU) e dispositivo físico não validados.

### Pendências

- Validar em GPU real e medir FPS por tier.
- Revisão visual do dono em dispositivo físico.
- Decidir se o rosto deve aparecer acima da dobra em 640 e 768 px.
- Avaliar sobrancelhas/cabelo e olhos do modelo (fora do escopo desta fatia).

## Checklist manual para o dono

- Intro: aparece uma vez por sessão; "Pular" encerra.
- Mouse gira a cabeça com ponteiro fino em telas ≥ 1024 px.
- Hover em botões e links do nav.
- Scroll: progresso, reveal das seções, seção ativa no nav e estados do HUD.
- FAQ: abre e fecha com animação.
- Modal "Detalhes do plano": Esc, clique fora e retorno de foco ao botão.
- Reduced motion no sistema operacional: intro, reveal e parallax desligados.
- Desativar WebGL no navegador: fallback SVG aparece.
- Celular real: layout em 390 px e holograma no hero.
- Perda de contexto WebGL: simular com `WEBGL_lose_context` e conferir fallback.
- Header entre 768 e 1100 px: hambúrguer aparece, sem links quebrados.

## Tema claro, checkout e holograma (2026-12-08)

- Site só claro (branco + vinho): tema escuro, botão de tema e `theme.ts` removidos. Fundo em camadas claro (faixas branco/off-white alternadas, brilhos vinho, grade fina). Terminal da demo claro; CTA final vinho.
- Holograma no claro: pontos com `NormalBlending` e `uLight` no shader de pontos. Com `prefers-reduced-motion` o 3D continua, como quadro estático (`HoloFace.renderStill`); antes caía no SVG.
- Checkout: rota `/checkout?plano=mensal|anual|vitalicio` (`pages/Checkout.tsx`): escolha do plano, resumo, aceite dos termos, botão para a Stripe. Cards e modal apontam para ela.
- Promoção anual: R$ 700,00 no ano no lugar de 12 x R$ 69,90 (R$ 838,80); economia R$ 138,80; equivale a R$ 58,33/mês (`compareAtCents`, `savingsCents`, `monthlyEquivalentCents` em `packages/shared/src/plans.ts`).
- Dev: `vite.config.ts` faz proxy de `/checkout/sessions` para `http://localhost:3001` (`npm run dev:api`).
- Pendente (dono): `connect-src` no CSP de `vercel.json` ou rewrite `/checkout/sessions` para a origem da API em produção; `.env` do servidor com chaves Stripe.

## Redesign claro "White Edition" (2026-12-08)

- Tokens (`packages/ui/src/tokens.css`): branco `#FFFFFF`, off-white `#F7F6F3`, suave `#F1EFEC`, texto `#171717`, secundário `#65615F`, borda `#E8E4E0`, vinho `#721C2D` / `#4B101D` / `#913246`. `--k-void` agora aponta para a superfície.
- Sem seções escuras: CTA final off-white com botão vinho; véu da intro, nó da linha "Como funciona" e botão de pular da intro claros; header branco translúcido com sombra suave ao rolar.
- Copy: hero "Desenvolva com inteligência. Trabalhe com estrutura." e CTA final novo (`content/landing.ts`, `pages/Landing.tsx`).
- Holograma preservado: `git diff` vazio em `hologram/**`, `HoloStage`, `HoloFallback`, `HoloErrorBoundary`, `Hologram.css` e `public/models`. Efeito indireto: `Hologram.css` lê `--k-bg` (`#F5F3F0` para `#F7F6F3`), só um tom no fundo externo.
- Preços finais (docs/GO_LIVE.md): mensal R$ 49,90, anual R$ 598,80 (12 x 49,90, sem desconto: promoção removida), vitalício R$ 170,00. Páginas legais de cancelamento e reembolso marcadas como pendentes; links "Entrar" no header e no rodapé.
- Validado: typecheck, lint, build, 208 testes, teste de navegador do Header (390/639/640/641/1440) e capturas em 360 a 1920 px sem overflow horizontal (`.qa-redesign/white-*.png`).
