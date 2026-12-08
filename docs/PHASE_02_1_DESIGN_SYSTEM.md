# Fase 02.1 — Design system

Escopo: tokens, componentes e movimento da landing imersiva (`apps/web`). Fonte dos valores: `packages/ui/src/tokens.css`, `apps/web/src/components/*`, `apps/web/src/styles.css`, `apps/web/src/hologram/quality.ts`.

## Redesign da landing

A interface combina preto, branco e vinho, títulos em serifa local, texto corrido sem serifa e legendas monoespaçadas. Capítulos, demonstração e adaptação entre larguras ficam em `landing-redesign.css`. Menu, planos, modal, FAQ e rodapé ficam em `commercial-redesign.css`. O rosto é um modelo 3D de cabeça (GLB) renderizado como holograma em Three.js, com pôster SVG quando o movimento é reduzido ou não há WebGL. A renderização pausa quando a área do rosto sai da tela. Evidências em `.qa-redesign/` (arquivos `*-v2*.png`).

## Paleta e tokens

Tema escuro é o padrão. O tema claro foi conferido em 1440 px (hero e Recursos).

| Token | Valor | Uso |
| --- | --- | --- |
| `--k-black` / `--k-black-2` | `#090909` / `#121212` | Fundo e superfície do tema escuro |
| `--k-offwhite` | `#F5F3F0` | Fundo claro e texto no escuro |
| `--k-silver` | `#D0CDCA` | Texto secundário no escuro |
| `--k-wine` | `#721C2D` | Accent principal (preenchimento no escuro, texto e preenchimento no claro) |
| `--k-wine-light` | `#913246` | Borda, brilho, hover de preenchimento, rim do holograma |
| `--k-wine-deep` | `#4B101D` | Hover no claro, base do holograma |
| `--k-accent-text` (escuro) | `--k-offwhite` | Texto de destaque no escuro |
| `--landing-accent-text` (escuro) | `--k-silver` | Texto de destaque na landing, escuro |

`--k-holo-cyan` e `--k-holo-blue` mantêm os nomes antigos, mas apontam para `--k-wine-light` e `--k-wine`. Não existe ciano, azul nem rosa na paleta.

### Regras de contraste

Medido (WCAG 2.x):

| Par | Razão | Veredito |
| --- | --- | --- |
| `#F5F3F0` sobre `#721C2D` | 9,88:1 | texto de botão primário: AA e AAA |
| `#F5F3F0` sobre `#913246` | 6,90:1 | texto sobre hover de botão: AA |
| `#721C2D` sobre `#F5F3F0` | 9,88:1 | vinho como texto no claro: AA |
| `#913246` sobre `#090909` | 2,61:1 | falha AA |
| `#721C2D` sobre `#090909` | 1,82:1 | falha AA |

Regras: no tema escuro nenhum vinho serve como texto; texto de destaque é `#F5F3F0`/`#D0CDCA`. `#913246` só aparece como borda, linha, brilho, ícone decorativo ou fundo com texto claro por cima. `#721C2D` é fundo de botão, nunca texto sobre preto. No claro, o vinho pode ser texto.

Verificação de cor rosada: `getComputedStyle` em todos os elementos visíveis (`color`, `background-color`, borda, `fill`, `stroke`) em 390, 640, 768, 1024, 1440 e 1920 px (escuro) e 1440 px (claro). Critério: matiz 290–350°, saturação acima de 12% e luminosidade acima de 40%. Resultado: 0 ocorrências. A checagem não cobre os pixels do canvas WebGL (ver Hologram).

## Tipografia

- Fontes do sistema. `--k-font-sans`: `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
- `--k-font-mono`: `ui-monospace, 'SF Mono', 'Cascadia Mono', Consolas, monospace`. Usada em rótulos de seção e no HUD.
- Inter foi removida da pilha de fontes; antes, só era usada quando instalada localmente. Não há web font carregada.
- Fontes proprietárias da Anthropic não são usadas: não há licença para a landing.

## Duração e easing

- `--k-duration`: 160 ms. `--k-duration-slow`: 320 ms.
- `--k-ease`: `cubic-bezier(0.2, 0, 0, 1)`.
- Com `prefers-reduced-motion: reduce`, as duas durações viram 0 ms.

## Button

Arquivo: `apps/web/src/components/Button.tsx`.

- Variantes: `primary` (accent sólido), `secondary` (borda `--k-line`, hover com borda accent), `ghost` (texto, hover com accent-hover).
- Tamanhos `md` e `lg`. `fullWidth` ocupa a largura do pai.
- `loading`: o conteúdo fica com `opacity-0` para preservar a largura e o nome acessível; aparece um spinner (`.k-spinner`, 800 ms, parado com reduced motion). Ficam ativos `aria-busy` e `disabled`.
- Luz de hover: transição de cor, borda e `transform` em `--k-duration`. Escala 0.98 em `:active`.

## Modal

Arquivo: `apps/web/src/components/Modal.tsx`.

- Usa `<dialog>` nativo com `showModal()`. Esc fecha pelo comportamento nativo (`onCancel` tratado). Clique fora do conteúdo (no próprio dialog) fecha.
- Foco vai para dentro ao abrir e volta ao gatilho ao fechar.
- `aria-labelledby` aponta para o título; `aria-describedby` para a descrição, quando existir.
- Botão de fechar com `aria-label="Fechar"`.
- Com o modal aberto, `overflow: hidden` no `<html>` trava o scroll da página.
- Entrada: `modal-in` (escala 0.96 para 1 e opacidade) e backdrop com `modal-fade-in`, ambos em `--k-duration-slow`.
- Saída: classe `closing` com `modal-out` e `modal-fade-out`. Remove o dialog em `animationend`. Com reduced motion, ou se o dialog não estiver aberto, fecha sem animação.
- Uso: "Detalhes do plano". Checkout continua desabilitado.

## Motion

- `prefers-reduced-motion: reduce` desliga: entrada `.rise`, parallax, spinner, animação do modal, transições de duração e o intro do holograma.
- Limite de flashes: o shader do holograma faz cerca de 0.12 varreduras por segundo (comentário em `hologram/HoloFace.ts`), abaixo do limite de 3 por segundo. Não medido em navegador.
- Elementos decorativos (HUD, canvas) ficam fora da leitura de tela quando não carregam conteúdo.

### Reveal, scroll e parallax

- `Reveal.tsx`: revela os filhos uma vez ao entrar na tela, com `IntersectionObserver` e `threshold: 0.12`. O estado oculto é só CSS, ativo com `html.js` e sem reduced motion. Sem `IntersectionObserver`, o conteúdo aparece.
- Progresso de scroll: `scrollProgress(scrollY, maxScroll)` em `lib/scroll.ts`, limitado a 0..1. Sem faixa rolável, retorna 0.
- Seção ativa: store em `lib/activeSection.ts`, usada no `aria-current` do nav.
- Parallax: `animation-timeline: view()` dentro de `@supports`. Sem suporte, o conteúdo aparece sem parallax.
- Header ganha borda e sombra com `scrollY > 8`.

## HUD

- `StatusHud`: chip decorativo cujo texto espelha a seção atual. Fica fora da árvore de acessibilidade para não repetir leitura.
- Cantos HUD (`.k-hud`): cantos de 12 px, opacidade 0.7, cor `--k-hud`.
- Dot do `.k-chip` com brilho `--k-holo-cyan`.

## Recursos

Seção `#recursos` (`Landing.tsx`, estilos em `landing-redesign.css`): cabeçalho (kicker, título, introdução) e grade de 6 cards (`Agentes por papel`, `Skills especializadas`, `Regras e rubricas`, `Roteador e modelos`, `Segundo cérebro`, `Monitor de limites e ponte`). Cada card tem ícone, título, descrição, uma linha de uso e um filete vinho.

- Colunas: 1 (até 639 px), 2 (a partir de 640 px), 3 (a partir de 1024 px).
- Os cards de uma mesma linha têm a mesma altura (`.landing-resource-grid` com `.landing-resource-slot` e `.landing-resource`; a linha de uso fica no fim do card).
- Medido: alturas por linha iguais em 390 (304), 640 (327), 768 (304), 1024 (336), 1440 (302) e 1920 (302) px; nenhum elemento com `overflow` oculto e conteúdo cortado; texto sem corte nas capturas.

## Layout das seções (redesign v3)

Cada seção tem layout próprio; estilos em `landing-sections.css` (o resto da base em `landing-redesign.css`). Conteúdo, preços, planos, rotas, CTAs, textos legais e status "planejado" não mudaram.

- **O problema:** três colunas numeradas (01–03) com filete superior que fica vinho no hover/foco.
- **Produto:** coluna editorial + contadores animados (`PRODUCT_STATS`: 8 agentes, 8 skills, 2 ferramentas, valores já presentes no texto de `FEATURES`) e painel "Pacote" com os 8 componentes de `FEATURES` e seu status. "Para quem é" e as ferramentas compatíveis ficam numa faixa abaixo. A seção continua clara nos dois temas.
- **Recursos:** grade de 6 cards iguais mantida; só o brilho do cursor mudou.
- **Demonstração:** painel de sessão sempre escuro (`ExploreSetup`), com `role="tablist"`/`tab`/`tabpanel`, tabulação por roving tabindex, setas, Home e End (`nextTabIndex`).
- **Como funciona:** `Timeline`, stepper vertical. O trilho acende por IntersectionObserver (nó e segmento viram vinho quando o passo cruza 60% da altura da tela; sem listener de scroll). Cada passo é um botão `aria-expanded`; um aberto por vez. O selo de status fica sempre visível.
- **Planos:** a modalidade escolhida ganha tag "Modalidade escolhida", barra e borda vinho, elevação (a partir de 640 px). Em mobile ela vem primeiro. Hover/foco: borda vinho.
- **Segurança:** grade de 5 garantias com ícones (3 + 2 a partir de 1024 px), cards `li` não interativos.
- **FAQ:** numeração 01–07, ícone circular que gira e vira "−", filete vinho no item aberto, cabeçalho fixo (sticky) em telas largas.
- **CTA final:** faixa sempre escura com brilho vinho que respira (só enquanto visível) e órbitas com parallax por `view()`.

Interações transversais:

- Brilho do cursor: `useCursorGlow`, um listener `pointermove` passivo no `.landing`, atualizado por rAF, escreve só `--gx/--gy` nos `[data-glow]`; desligado com reduced-motion e `hover: none`.
- Stagger do reveal: `--i` de cada `Reveal` vira `transition-delay` (80 ms por passo).
- Contador (`Counter`): sobe uma vez ao entrar na tela; valor final direto com reduced-motion ou sem IntersectionObserver; valor final sempre acessível via `sr-only`.
- Reduced-motion: sem contador, reveal, elevação, glow animado, stagger nem parallax; as durações dos tokens vão a 0.
- Utilitários puros testados em `lib/landingUtils.ts`.

Verificação (Edge headless/SwiftShader, build + preview 4173, capturas `*-v3*.png` em `.qa-redesign/`): sem overflow horizontal em 390, 640, 768, 1024, 1440 e 1920 px (apenas glow/órbita decorativos extrapolam e são cortados por `overflow: hidden`); varredura de cor sem rosa/roxo nos temas escuro e claro; sem erros de console.

## Hologram

Arquivos: `apps/web/src/hologram/*`, `apps/web/src/components/HoloStage.tsx`.

- Render com `three` puro (`ShaderMaterial`, GLSL em `hologram/shaders.ts`). Sem React Three Fiber.
- Modelo: cabeça `apps/web/public/models/head.glb` (Human Base Meshes, Blender Studio, Dan Ulrich, CC0, cabeça e pescoço masculinos realistas, modificado). Origem, licença, crédito (rodapé) e pipeline de exportação em `docs/ASSETS.md`. O arquivo tem 673.992 bytes (24.104 vértices, só POSITION e NORMAL). `headModel.ts` carrega e converte a geometria para float32; o modelo já vem em unidades de cena (sem escala, afinamento ou escultura em runtime).
- Anatomia e renderização:
  - Pele: malha com sombreamento vinho (base `#4B101D`, rim `#913246`, brilho branco discreto), luz de chave com contraste real para o relevo (nariz, lábios, pálpebras, mandíbula) e realce de borda por curvatura (`fwidth`). Pré-passada de profundidade (só profundidade, mesmo vertex shader) para o interior da cabeça nunca aparecer.
  - Olhos: o modelo tem pálpebras abertas e órbitas reais. Um globo procedural (esclera cinza escura neutra, íris vinho de 11,7 mm sobre um globo de 24 mm, pupila, brilho pequeno) fica na posição exata da esclera do modelo (`EYE_MODEL` em `facePoints.ts`) e aparece pela abertura das pálpebras; a pré-passada de profundidade o oculta atrás da pele. A piscada varre uma pálpebra superior sobre o globo no shader. O olhar segue o ponteiro (`clampGaze`), atenuado no shader (yaw 0,8, pitch 0,3) para a íris nunca rolar sob a pálpebra.
  - Partículas: amostradas na superfície com `MeshSurfaceSampler` (semente fixa, pontos do fundo da cabeça reamostrados), mais uma órbita de partículas. Cor inicial mistura vinho e rim para o acúmulo aditivo não virar rosa.
  - Brilho por tier (`exposure` em `quality.ts`): uniform `uExposure` multiplica cor e alfa e aumenta levemente o tamanho dos pontos. Sem custo extra de draw.
  - Tema claro (`uLight`): pele mais densa e escura, senão a pele translúcida clareia sobre a página e fica rosada.
- Lógica pura e testada: pontos/olhos (`facePoints`), estado (`faceState`), rotação e piscada (`holoMath`), órbita (`orbit`), layout (`layout`), capacidades (`capabilities`), qualidade e governador de FPS (`quality`).
- Chunks lazy (carregam após idle; `HoloStage` importa `HoloFace` e `headModel`): `HoloFace` (three e `MeshSurfaceSampler`, 370,78 kB, 90,16 kB gzip), `facePoints` (220,71 kB, 58,39 kB gzip; código three compartilhado) e `headModel` (47,31 kB, 14,01 kB gzip). Nenhum entra no bundle principal. Origem exata da divisão do `facePoints` não investigada.
- Fallback: pôster SVG quando não há WebGL, o chunk falha ou o movimento é reduzido. `HoloErrorBoundary` isola erros de render.
- Intro de cerca de 1,5 s com botão "Pular", uma vez por sessão; desligada com reduced motion ou sem WebGL.
- Mouse gira a cabeça só com ponteiro fino e largura de pelo menos 1024 px.
- Modos de layout (`layout.ts`): `hero` (fps do tier) e `paused` (loop parado).
- Enquadramento: `HoloStage` ajusta escala à caixa `#hero-visual`. Abaixo de 640 px o fator é 1,02 (antes 0,95) e a caixa tem `min-height: 17rem`, para a cabeça não ficar pequena no mobile.

### Tiers de qualidade

Definidos em `hologram/quality.ts`. Máximo de partículas: 6000.

| Tier | Partículas | Órbita | `dprCap` | FPS alvo | `exposure` |
| --- | --- | --- | --- | --- | --- |
| high | 6000 | 900 | 2 | 60 | 1 |
| medium | 3000 | 450 | 1.5 | 45 | 1.15 |
| low | 1200 | 150 | 1.25 | 30 | 1.55 |

- `saveData` força `dprCap` 1. Largura abaixo de 640 px escolhe `low`; abaixo de 1024 px, `medium`.
- O governador de FPS rebaixa o tier quando a mediana do delta bruto do `requestAnimationFrame` passa de 1,5x o orçamento de 60 Hz (25 ms).
- `dprCap` limita a resolução do canvas em telas de alta densidade.
- Os FPS e tiers são alvos de configuração. Não foram medidos em GPU real (só SwiftShader).

### Limitações do rosto

- O modelo é careca e sem sobrancelhas, cílios e cabelo (a malha original não os tem como objetos). Olhos procedurais em cima da esclera do modelo.
- Geometria nativa: o modelo CC0 já tem lábios com rima oral, narinas, pálpebras, queixo e mandíbula. Foram removidos `slimPoint`/`slimFactor`, a subdivisão, `liftLowerFace`, `sculptPoint` (`faceSculpt.ts`) e `FACE_DETAIL` do shader (bump dos lábios, linha da rima, sombra da mandíbula): duplicariam a geometria real.
- Cabelo removido (casca, shaders, `HAIRLINE`, partículas extras e `hair.ts`). Pele mais vinho escuro: key e rim reduzidos, sem tom framboesa. 
- Look JARVIS: rosto humanoide limpo vindo da malha nativa (24 mil vértices), linhas de scan finas (`sin(y * 210)`), rim vinho, pescoço dissolvido por `NECK_FADE` (`-1.05` a `-0.66`, abaixo do queixo em `y` ~ -0,56). Paleta só `#4B101D`, `#721C2D`, `#913246`, `#F5F3F0`.
- Limites conhecidos: o corte do pescoço é irregular (decimação), escondido pelo fade; sem sobrancelhas e cílios; a íris é procedural e o olhar é limitado (yaw 0,8, pitch 0,3). O modelo é um rosto neutro, não um retrato.
- O rosto 3D só aparece abaixo da dobra em 640 e 768 px (layout empilhado).
- Nas capturas de página inteira o canvas fixo não é composto (área vazia no hero e viewport repetida no fim): artefato da captura, não da página.
- Cerca de 1% a 1,5% dos pixels do rosto no escuro são claros e saturados (brilhos brancos e acúmulo aditivo de pontos); a mediana é vinho. Não é rosa dominante, mas não é zero.
