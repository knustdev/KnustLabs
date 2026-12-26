# Sistema de design: Instrumento de calibração

Referência do redesenho. Plano em `REDESIGN_MASTERPLAN.md`. Tokens em `apps/web/src/design/tokens.css`.

## 1. Princípios

- Precisão por tipografia e alinhamento. Sem sombras decorativas, gradientes, parallax ou brilho.
- Tema somente claro.
- Vinho é sinal: aparece em menos de 5% da superfície.
- Sem rosa, roxo, neon ou fundo preto.

## 2. Cor

| Token | Valor | Uso |
|-------|-------|-----|
| `--color-surface` | `#FFFFFF` | Fundo principal, cards |
| `--color-canvas` | `#F7F6F3` | Off-white: fundo da página |
| `--color-subtle` | `#F1EFEC` | Faixas e áreas secundárias |
| `--color-ink` | `#171717` | Texto principal |
| `--color-muted` | `#65615F` | Texto secundário |
| `--color-line` | `#E8E4E0` | Linhas e réguas |
| `--color-signal` | `#721C2D` | Vinho: sinal |
| `--color-signal-strong` | `#4B101D` | Vinho: hover e pressed |
| `--color-signal-soft` | `#913246` | Vinho suave |

Vinho (`--color-signal`) é usado somente em:

- CTA primário.
- Item de navegação ativo.
- Anel de foco.
- Valor-chave de dado.

Proibido: rosa, roxo, neon, fundo preto.

### Contraste (WCAG)

| Par | Razão | Uso |
|-----|-------|-----|
| `#65615F` sobre `#F7F6F3` | ~5.8:1 | Aprovado para texto |
| `#65615F` sobre `#E8E4E0` | ~4.9:1 | Evitar texto pequeno |
| `#171717` sobre `#F7F6F3` | verificar no CP1 | Texto principal |
| `#FFFFFF` sobre `#721C2D` | verificar no CP1 | CTA primário |
| `#721C2D` sobre `#FFFFFF` | verificar no CP1 | Texto de sinal |

Meta: 4.5:1 para texto normal, 3:1 para texto grande e componentes de UI. Valores verificados em `REDESIGN_VALIDATION.md`.

## 3. Tipografia

- Família: fonte do sistema (grotesca). Sem `@fontsource`, sem CDN.
- Mono: fonte mono atual, para índices e rótulos de dado.
- Serif atual: abandonada.
- Pesos: 450 (corpo) e 600 (títulos).
- Títulos com tracking negativo.
- Escala (px): 12, 14, 16, 18, 24, 32, 48, 64.

## 4. Espaço, grade e forma

- Grade: 12 colunas, largura máxima 80rem, margens `clamp(20px, 5vw, 64px)`, gutter 24px.
- Base: 4px. Escala de espaço: 4 a 128 px.
- Raios: 2, 4 e 8 px.
- Bordas: 1px, cor `--color-line`.
- Sombra: um nível apenas.
- Z-index: via tokens. `--k-z-canvas` preservado para o holograma.

## 5. Motion

- Duração: 160 a 240 ms.
- Usos permitidos: feedback de foco e hover (régua), mudança de estado, reveal, efeitos ligados à rolagem e animação decorativa em loop.
- Todo loop e toda animação por script param na pausa global do visitante.
- Título com efeito de rolagem só se desloca (transform), sem reduzir opacidade nem cobrir texto; o portal não tem esse efeito.
- Movimento sempre ativo, mesmo com movimento reduzido no sistema (decisão do dono, issue #15). Não consultar `prefers-reduced-motion`; `lib/alwaysMotion.test.ts` falha se aparecer fora dos arquivos congelados.
- Pausa do visitante: `MotionToggle` grava `html[data-motion="paused"]` e a escolha no `localStorage` (`lib/motion.ts`). Pausado, nenhum texto some. Animação por script assina `subscribeMotion`.

## 6. Índices e rótulos

- Índice de seção: `§02 / PRODUTO`, em mono, com régua.
- Rótulo de dado: mono, caixa alta, `--color-muted`.

## 7. Primitivos

Localização: `apps/web/src/components/ui/` (ou pasta equivalente do projeto). Cada primitivo tem teste co-localizado.

| Primitivo | Função |
|-----------|--------|
| Container/Grid | Largura máxima, margens e grade de 12 colunas |
| Section (índice) | Seção com índice `§NN / ROTULO` |
| Eyebrow | Rótulo pequeno acima de títulos |
| Heading | Títulos h1 a h4 com escala e tracking |
| Button | Variantes primária e secundária |
| TextLink | Link de texto com régua no hover |
| Card/Panel | Superfície com borda 1px |
| Badge/StatusBadge | Estado com rótulo |
| Field/Input | Campo de formulário com label |
| Notice | Aviso inline |
| DataList/Table | Lista de pares e tabela de dados |
| EmptyState/UnavailableCard | Estado vazio e indisponível |
| Skeleton | Carregamento |
| Modal | Diálogo acessível |
| Accordion | Disclosure múltiplo |
| Tabs | Abas acessíveis |
| Ruler/Divider | Régua e separador |
| Icon | Ícone com `aria-hidden` ou rótulo |
| Wordmark | Marca |

### Restrição do Button

`buttonClasses` deve manter as classes que os testes exigem: `bg-accent`, `px-5`, `border-line`, `px-7`, `w-full`, `opacity-0`.

## 8. Compatibilidade

- Aliases `--k-*` legados permanecem até o CP6.
- Novos componentes usam tokens novos.
- CSS morto é removido só no CP6, com grep de uso antes de excluir.

## 9. Regras de implementação

- Sem bibliotecas novas.
- Sem `<style>`, `dangerouslySetInnerHTML` ou `setAttribute('style')` (csp.test).
- Sem texto novo nem alteração de copy coberta por teste.
- Holograma: não tocar nos arquivos do manifesto.

## 10. Paleta e contraste (Fatia 2)

Escopo: `/conta`, `/entrar` e `/checkout*`, no tema escuro "ink". A landing (`/`) e as páginas legais seguem no tema claro das seções 2 a 3; onde houver conflito, esta seção vale só para o escopo acima. Fonte única: `apps/web/src/design/tokens.css`. O tema entra por `html:has(.kp-shell | .auth-page | .checkout-page)`, sem tocar a landing. `packages/ui/src/tokens.css` (`--k-*`) é só alias.

### Tokens

| Token | Valor | Uso |
|-------|-------|-----|
| `--ink-950` | `#080808` | Fundo da página (`--bg` no tema) |
| `--ink-900` | `#0D0A0B` | Campos, rodapé, código |
| `--surface` | `#151012` | Cartões e sidebar (só dentro do tema; fora dele fica o claro) |
| `--surface-raised` | `#21171B` | Superfície elevada, popovers, abas |
| `--border` | `#302329` | Divisor decorativo |
| `--border-strong` | `#7A7174` | Borda de controle (3:1 ou mais) |
| `--wine-700` | `#570D20` | Painéis de marca (aside de login e checkout) |
| `--wine-600` | `#74162F` | Preenchimento: pílula ativa, botão primário |
| `--wine-500` | `#922440` | Hover, bordas de apoio. Nunca texto |
| `--offwhite` | `#F5F1EB` | Texto principal, foco, link |
| `--text-muted` | `#A8A0A2` | Texto secundário (`--info`) |
| `--ok` | `#3F9D6B` | Sucesso |
| `--warn` | `#D99A2B` | Atenção |
| `--danger` | `#E5584F` | Erro: sempre com ícone e texto |

`--surface` e `--danger` já existiam no tema claro com outro valor; os oficiais valem só dentro do tema escuro. Estados: seleção usa vinho (fundo `--wine-700` misturado, borda `--wine-500`, ponto off-white); foco é `--focus` (off-white).

### Razões de contraste (WCAG 2.x, calculadas por script)

Texto exige 4,5:1 ou mais; UI, 3:1 ou mais. Valores arredondados a duas casas.

| Cor | sobre `#080808` | sobre `#0D0A0B` | sobre `#151012` | sobre `#21171B` | Uso |
|-----|------|------|------|------|-----|
| off-white `#F5F1EB` | 17,80 | 17,52 | 16,74 | 15,51 | Texto |
| muted `#A8A0A2` | 7,83 | 7,71 | 7,37 | 6,83 | Texto |
| ok `#3F9D6B` | 5,96 | 5,86 | 5,60 | 5,19 | Texto e UI |
| warn `#D99A2B` | 8,21 | 8,08 | 7,72 | 7,15 | Texto e UI |
| danger `#E5584F` | 5,57 | 5,48 | 5,24 | 4,85 | Texto e UI |
| info `#A8A0A2` | 7,83 | 7,71 | 7,37 | 6,83 | Texto |
| border-strong `#7A7174` | 4,24 | 4,17 | 3,98 | 3,69 | UI (controles) |
| wine-500 `#922440` | 2,43 | 2,39 | 2,29 | 2,12 | Só ícone, borda e hover (menos de 4,5): nunca texto |
| border `#302329` | 1,33 | 1,31 | 1,25 | 1,16 | Divisor decorativo, sem informação |

| Texto sobre preenchimento | Razão |
|---------------------------|-------|
| off-white sobre `--wine-700` | 12,58 |
| off-white sobre `--wine-600` | 9,83 |
| off-white sobre `--wine-500` | 7,32 |

Ajustes em relação ao proposto: `--danger` passou de `#D4453D` (3,92 sobre `--surface-raised`, reprovado) para `#E5584F` (4,85 mínimo). `--ok` (`#3F9D6B`) e `--warn` (`#D99A2B`) passaram como propostos. `--border-strong` foi acrescentado porque `--border` (1,16 a 1,33) não serve como borda de controle. `--danger` contra `--wine-500`: razão de luminância 2,29; a distinção vem também do matiz (vermelho alaranjado, 3 graus, contra vinho, 345 graus) e do ícone.

Regra: vinho `--wine-600` e `--wine-500` ficam abaixo de 3:1 sobre as tintas, então só aparecem como preenchimento (com texto off-white dentro), borda de apoio ou hover. Texto de destaque e link são off-white. O teste `design/tokens.test.ts` recalcula estas razões a partir dos tokens e falha se uma cair abaixo do limite.

### Escala tipográfica semântica

Só Hanken Grotesk (`--font-ui`) e Source Serif 4 (`--font-display`). Cada papel é um `font` shorthand (`--type-*`) mais um tracking (`--type-*-tracking`); as classes `.type-*` em `design/components.css` aplicam os dois.

| Papel | Família | Tamanho / peso / altura |
|-------|---------|-------------------------|
| `--type-display` | Source Serif 4 | 32 a 48 (fluido) / 500 / 1,1 |
| `--type-page` | Source Serif 4 | 24 a 32 (fluido) / 500 / 1,15 |
| `--type-section` | Hanken | 24 / 600 / 1,25 |
| `--type-card` | Hanken | 18 / 600 / 1,3 |
| `--type-body` | Hanken | 16 / 450 / 1,55 |
| `--type-desc` | Hanken | 14 / 450 / 1,5 |
| `--type-label` | Hanken | 14 / 600 / 1,3 |
| `--type-meta` | Hanken | 12 / 500 / 1,4 |
| `--type-nav` | Hanken | 14 / 500 / 1,4 |
| `--type-button` | Hanken | 14 / 600 / 1 |

No escopo não há `font-size` avulso nem `text-sm`/`text-base`/`text-xs`/`text-lg`/`text-2xl`; o teste de guarda falha se voltarem.
