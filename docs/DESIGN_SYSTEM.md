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
- Usos permitidos: feedback de foco e hover (régua), mudança de estado, reveal único.
- Proibido: parallax, animação decorativa em loop.
- `prefers-reduced-motion: reduce` zera transições e animações.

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
