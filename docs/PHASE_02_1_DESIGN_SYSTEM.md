# Fase 02.1 — Design system

Escopo: tokens, componentes e movimento da landing imersiva (`apps/web`). Fonte dos valores: `packages/ui/src/tokens.css`, `apps/web/src/components/*`, `apps/web/src/styles.css`, `apps/web/src/hologram/quality.ts`.

Status: implementado. Validação visual parcial (ver `PHASE_02_1_IMPLEMENTATION.md`).

## Paleta e tokens

Tema escuro é o padrão. O tema claro existe, mas não foi polido nesta fase.

| Token | Valor | Uso |
| --- | --- | --- |
| `--k-void` | `#07070a` | Fundo do palco 3D e base do tema escuro |
| `--k-holo-cyan` | `#4de3ff` | Destaque holográfico (HUD, dot do chip, underline ativo) |
| `--k-holo-blue` | `#2f6bff` | Segunda ponta do gradiente holográfico |
| `--k-glow` | `rgb(77 227 255 / 0.35)` | Brilho holográfico |
| `--k-accent` (escuro) | `#c46a8c` | Accent do tema escuro. 4.93:1 sobre `#171719` (AA texto), 4.37:1 sobre a superfície `#222225` |
| `--k-accent-hover` (escuro) | `#d28aa8` | Hover do accent em texto |
| `--k-surface` (escuro) | `#222225` | Superfície de cards e modal |

O accent do tema claro é o vinho `--k-wine`, com hover `#5c2437`.

O accent `#c46a8c` sobre `#222225` tem 4.37:1, abaixo de 4.5:1. Por isso o hover de texto usa `--k-accent-hover`. O texto sobre accent usa `--k-accent-contrast` (preto no escuro).

## Tipografia

- Fontes do sistema. `--k-font-sans`: `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
- `--k-font-mono`: `ui-monospace, 'SF Mono', 'Cascadia Mono', Consolas, monospace`. Usada em rótulos de seção e no HUD.
- Inter foi removida. Não há web font carregada.
- Fontes proprietárias da Anthropic não são usadas: não há licença para a landing.

## Duração e easing

- `--k-duration`: 160 ms. `--k-duration-slow`: 320 ms.
- `--k-ease`: `cubic-bezier(0.2, 0, 0, 1)`.
- Com `prefers-reduced-motion: reduce`, as duas durações viram 0 ms.

## Button

Arquivo: `apps/web/src/components/Button.tsx`.

- Variantes: `primary` (accent sólido), `secondary` (borda `--k-line`, hover com borda accent), `ghost` (texto, hover com accent-hover).
- Tamanhos `md` e `lg`. `fullWidth` ocupa a largura do pai.
- `loading`: o conteúdo fica `invisible` para não mudar a largura; aparece um spinner (`.k-spinner`, 800 ms, parado com reduced motion). Ficam ativos `aria-busy` e `disabled`.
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

## Hologram

Arquivos: `apps/web/src/hologram/*`, `apps/web/src/components/HoloStage.tsx`.

- Render com `three` puro (`ShaderMaterial`, GLSL em `hologram/shaders.ts`). Sem React Three Fiber.
- Lógica pura e testada: pontos do rosto (`facePoints`), estado (`faceState`), rotação e piscada (`holoMath`), órbita (`orbit`), layout (`layout`), capacidades (`capabilities`), rng e governador de FPS (`quality`).
- Chunk lazy: `three` e `HoloFace` carregam após idle (`requestIdleCallback` com timeout de 400 ms; fallback `setTimeout` de 200 ms).
- Fallback: poster SVG quando não há WebGL ou o chunk falha. `HoloErrorBoundary` isola erros de render.
- Intro de 2 s com botão "Pular". Roda uma vez por sessão (`sessionStorage`). Desligada com reduced motion ou sem WebGL.
- Mouse gira a cabeça só com ponteiro fino e largura de pelo menos 1024 px. A rotação é suavizada (`dampStep`).
- Modos de layout (`layout.ts`): `hero`, `ambient` (escala 0.55, opacidade 0.35, 30 fps) e `paused` (loop parado).

### Tiers de qualidade

Definidos em `hologram/quality.ts`. Máximo de partículas: 9000.

| Tier | Partículas | Órbita | `dprCap` | FPS alvo |
| --- | --- | --- | --- | --- |
| high | 9000 | 900 | 2 | 60 |
| medium | 5000 | 450 | 1.5 | 45 |
| low | 2200 | 150 | 1.25 | 30 |

- `saveData` força `dprCap` 1.
- O governador de FPS rebaixa o tier (`high` para `medium`, depois `low`) quando a mediana do delta bruto do `requestAnimationFrame` (cadência do display, não o intervalo limitado pelo teto de FPS) passa de 1,5x o orçamento de frame a 60 Hz (25 ms). Assim 45 fps alvo sob vsync de 60 Hz não rebaixa; carga lenta (ex.: 40 ms) rebaixa. Não sobe de volta. Display limitado a 30 Hz (economia de bateria) conta como lento e rebaixa.
- Trocar entre `hero` e `ambient` só muda o teto de FPS (`setFpsCap`). O tier já rebaixado e a geometria são preservados. O rebaixamento mantém o teto do modo e o `dprCap` do `saveData`.
- `dprCap` limita a resolução do canvas em telas de alta densidade.
- Os FPS e tiers são alvos de configuração. Não foram medidos em GPU real.
