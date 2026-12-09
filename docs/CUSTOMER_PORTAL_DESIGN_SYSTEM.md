# Portal do cliente: design system

Atualizado: 2026-12-09. Complementa [CUSTOMER_PORTAL_DESIGN.md](CUSTOMER_PORTAL_DESIGN.md) (identidade e responsividade da fase 03) e [CUSTOMER_PORTAL_COMPONENTS.md](CUSTOMER_PORTAL_COMPONENTS.md) (componentes). O design system do site está em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) e [PHASE_02_1_DESIGN_SYSTEM.md](PHASE_02_1_DESIGN_SYSTEM.md). Aqui fica só o resumo operacional do portal.

## 1. Paleta

Fonte única: `apps/web/src/design/tokens.css`. Tema claro apenas.

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#FFFFFF` | Fundo |
| `--surface` | `#F7F6F3` | Cartões, sidebar |
| `--ink` | `#171717` | Texto |
| `--muted` | `#65615F` | Texto secundário |
| `--line` | `#E8E4E0` | Divisores, bordas |
| `--signal` | `#721C2D` | Acento (ações, foco) |
| `--signal-deep` | `#4B101D` | Acento em hover e press |

Auxiliares no mesmo arquivo: `--surface-2` `#F1EFEC`, `--accent-ink`, `--signal-soft`, `--success`, `--warning`, `--danger`.

## 2. Tokens

`tokens.css` define, além das cores: escala de texto (`--text-12` a `--text-64`), pesos (450/500/600), tracking, leading, espaços (`--space-1` a `--space-32`), raios (`--radius-1` a `--radius-pill`), sombras (`--shadow-1` a `--shadow-3`), camadas (`--z-*`), durações (`--duration-*`), curvas (`--ease*`) e grade (`--grid-max`, `--grid-margin`). Aliases legados `--k-*` vêm de `@knust/ui/tokens.css`. Não crie valor solto em CSS de página: use o token.

## 3. Tipografia

| Papel | Família | Token |
|---|---|---|
| Interface | Hanken Grotesk | `--font-ui` |
| Títulos de exibição | Source Serif 4 | `--font-display` |
| Código | Monoespaçada do sistema | `--font-code` |

- Arquivos: `apps/web/public/fonts/hanken-grotesk-var-latin.woff2` e `source-serif-4-var-latin.woff2`. Declarados em `apps/web/src/design/fonts.css`, com fallbacks de métrica (`Hanken Fallback`, `Source Serif Fallback`) para evitar salto de layout.
- Ambas são licença **OFL**, auto-hospedadas (a CSP não permite fonte de terceiros).
- **A família tipográfica da Anthropic (Styrene, Tiempos) é proprietária e NÃO está em uso.** Não há arquivo dela no repositório.
- **Dependência documentada:** para usá-la, o dono precisa fornecer arquivos licenciados (com direito de uso web). Sem isso, a decisão vigente é Hanken Grotesk + Source Serif 4.
- **Pendência:** falta o texto da licença OFL junto às fontes (`apps/web/public/fonts/`). Dono: sessão do site.

## 4. Classes

| Prefixo | Onde | Exemplos |
|---|---|---|
| `kp-*` | Portal (`portal.css`, `components.css`, CSS de página) | `kp-shell`, `kp-sidebar`, `kp-card`, `kp-page-header`, `kp-muted`, `kp-danger`, `kp-skeleton`, `kp-pop`, `kp-search-*` |
| `ix-*` | Interação compartilhada (`design/motion.css`) | `ix-press` (escala ao pressionar), `ix-lift` (cartão sobe no hover), `ix-pop` (ícone cresce), `ix-turn` (ícone gira 90 graus) |
| `ac-*`, `ad-*`, `ah-*` | Assistente (chat, dock, holograma) | `ac-chip`, `ad-fab`, `ah-svg` |
| `as-*`, `ov-*` etc. | Página específica | `as-badge`, `kp-ov-*`, `kp-dl-*`, `kp-tut-*`, `kp-install-*` |

Regra: classe de página usa o prefixo `kp-` mais a sigla da página. Componente novo reutiliza `kp-card` e `PortalState` antes de criar estilo.

## 5. CSP

A CSP está em `apps/web/vercel.json`:

`default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self' https://heiymquvytxqzzoczmau.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`

Consequências para o portal:

- Sem `<style>` inline nem `style=""` com valor dinâmico que vire regra; use classe e CSS em arquivo. Atributos SVG de apresentação são permitidos.
- Sem script inline nem CDN. Fonte, vídeo (`media`, coberto por `default-src`) e imagem saem da mesma origem (`apps/web/public/`).
- Chamadas de rede só para a mesma origem (rewrites do `vercel.json`) ou o Supabase. Rota nova de API exige rewrite (ver [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md), seção 5).
- Sem iframe de terceiros (YouTube, Vimeo). `frame-ancestors 'none'` impede embutir o portal.

## 6. Movimento

- Durações: `--duration-press` 120 ms, `--duration-fast` 160 ms, `--duration-base` 240 ms, `--duration-slow` 400 ms.
- Curvas: `--ease`, `--ease-out`, `--ease-in-out`, `--ease-drawer`.
- Anime só `transform` e `opacity`.
- `prefers-reduced-motion`: `motion.css` e os CSS de componente reduzem o movimento. O holograma do assistente usa modo suave (continua animando de forma contida; ver commit `21dfdb5`).
- Toda interação clicável usa `ix-press`; cartão clicável usa `ix-lift`.

## 7. Acessibilidade

- Skip link e foco movido ao trocar de rota (`PortalShell`).
- Um `h1` por página, via `PageHeader`. Seções com `h2` e `aria-labelledby`.
- Estados de carga e erro usam `role="status"` ou `role="alert"`; o chat usa `role="log"` com `aria-live="polite"`.
- Alvo de toque (44 px) e foco visível: meta de projeto, ainda não medidos em navegador (ver validação).
- Contraste: `--muted` `#65615F` sobre `#FFFFFF` passa AA para texto normal. Não medido de novo nesta fase em navegador; ver [CUSTOMER_PORTAL_VALIDATION.md](CUSTOMER_PORTAL_VALIDATION.md).
- Gaveta mobile abaixo de 900 px (corte em 899 px).
