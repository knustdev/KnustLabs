# Phase 02.1 — Implementation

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
- Chunk lazy `HoloFace`: carrega após idle. Medido em build: 538.12 kB bruto, 134.22 kB gzip (Vite).
- Bundle principal (`index`): 355.23 kB bruto, 111.40 kB gzip (Vite). Baseline era 105.19 kB gzip. Aumento medido de 6.21 kB gzip. Não confere com a estimativa de +1.6 kB; a diferença vem do código de palco, HUD, intro e primitivos. Não investigado além disso.
- CSS: 33.88 kB bruto (baseline 22.40 kB), 7.77 kB gzip medido (baseline 5.19 kB).
- Headers de segurança ficam em `apps/web/vercel.json`. `vite.config.ts` lê esse arquivo e aplica os mesmos headers no `vite preview`.

## Decisões

- Sem React Three Fiber. Three puro reduz camadas e deixa o render sob controle direto.
- Sem GSAP. Animações são CSS (transições, `@keyframes`, `animation-timeline: view()`) e `requestAnimationFrame` onde preciso.
- Canvas fixo no desktop. Mobile mostra o holograma só no hero, em modo `ambient` ou `paused`.
- Tema escuro é o padrão. Tema claro não foi polido.
- `theme-init.js` é arquivo externo, não script inline. Motivo: a CSP proíbe script inline.
- `<dialog>` nativo para o modal (foco, Esc, backdrop e `aria-modal` vêm do navegador).
- `preview.headers` lê `vercel.json`, para o preview testar os mesmos headers da produção.

Itens fora da lista pedida, registrados aqui por transparência de escopo:

- `preview.headers` em `vite.config.ts` (acima): não estava na lista de entrega.
- `chunkSizeWarningLimit: 800` no build: o chunk lazy do `three` (538 kB bruto) dispara o aviso padrão de 500 kB; o limite evita ruído, sem mudar o bundle.
- Tema escuro como padrão, ignorando `prefers-color-scheme`: decisão de identidade visual; só a escolha salva do usuário muda o tema.
- Remoção da fonte Inter: o texto usa a pilha de fontes definida nos tokens, sem carregar a Inter.

## Dependências

- `three` 0.187.0 (runtime, lazy).
- `@types/three` 0.187.0 (dev).
- Nenhuma outra dependência nova.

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

- Animação, hover, scroll e intro completa NÃO validados visualmente em navegador.
- Layout a 390 px NÃO validado. O headless tem largura mínima maior que 390 px.
- Header em 834 px e 1024/1100 px: ajuste aplicado, não confirmado em tela.
- Tema claro não polido.
- Performance medida só em SwiftShader. GPU real não medida. FPS e tiers são alvos de configuração.
- LCP não medido.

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
