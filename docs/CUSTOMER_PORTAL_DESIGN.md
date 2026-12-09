# Área do cliente (portal /conta): design

Atualizado: 2026-12-08. Estado: implementado no front (`apps/web/src/portal/**`) com dados reais só nas rotas de acesso, licença, downloads, cobrança e visão geral. Demais áreas são placeholders explícitos. Nada disso está commitado nem publicado.

Documentos relacionados: `CUSTOMER_PORTAL_ROUTES.md` (rotas e dados), `CUSTOMER_PORTAL_COMPONENTS.md` (componentes), `CUSTOMER_PORTAL_BACKEND_CONTRACTS.md` (contratos da API) e `IMPLEMENTATION_STATUS.md` (andamento).

## Identidade

O portal é uma área de trabalho sóbria dentro da mesma marca do site. Ele não usa o tema escuro/HUD da landing. Traços da identidade:

- Fundo claro, superfícies brancas, bordas finas e cor de destaque vinho.
- Vinho como única cor de ação e de estado ativo. Não há gradiente no portal.
- Tipografia sem decoração. O título de página usa serif; o resto é sans de sistema.
- Rótulos técnicos (breadcrumb, selo de status, identificadores) em monoespaçada, em caixa alta.

### Paleta

Valores vindos de `packages/ui/src/tokens.css` (tema único claro; `color-scheme: light`).

| Papel | Token | Valor |
|---|---|---|
| Fundo da página | `--k-bg` (= `--k-offwhite`) | `#F7F6F3` |
| Superfície (cards, sidebar, topbar) | `--k-surface` (= `--k-white`) | `#FFFFFF` |
| Superfície secundária | `--k-surface-2` | `#F1EFEC` |
| Texto | `--k-text` (= `--k-black`) | `#171717` |
| Texto secundário | `--k-text-muted` | `#65615F` |
| Borda | `--k-border` | `#E8E4E0` |
| Ação / foco | `--k-accent`, `--k-focus` (= `--k-wine`) | `#721C2D` |
| Ação em hover | `--k-accent-hover` (= `--k-wine-deep`) | `#4B101D` |
| Texto de destaque | `--k-accent-text` | `#721C2D` |
| Realce secundário (não usar como texto) | `--k-wine-light` | `#913246` |
| Sucesso (selo "Disponível") | `--k-badge-ok` (definido em `styles.css`, = `--k-wine`) | `#721C2D` |
| Erro | `--k-danger` | `#A12A2A` |

Observações:
- `#913246` existe como token (`--k-wine-light`) mas não é usado como cor de texto. O documento de design da landing registra contraste insuficiente para texto sobre fundo escuro; no portal, usar só em elementos gráficos.
- `--k-success` (`#2F6B4F`) existe, mas o selo "Disponível" usa `--k-badge-ok`, que no tema claro é o vinho. Não há verde no portal.
- `portal.css` tem `#721c2d` escrito à mão em três regras (item ativo da sidebar, borda superior dos cards, hover do logout). Mesmo valor do token; migrar para `--k-accent` é trabalho de limpeza, sem efeito visual.

### Tokens `--k-*` usados pelo portal

- Cor: `--k-bg`, `--k-surface`, `--k-surface-2`, `--k-text`, `--k-text-muted`, `--k-border`, `--k-accent`, `--k-accent-text`, `--k-focus`, `--k-danger`, `--k-badge-ok`.
- Forma: `--k-radius-sm` (6px) nos cards de estado; `border-radius: 6px` fixo nos links da sidebar; `999px` (pílula) nos botões e selos.
- Sombra: `--k-shadow-sm` (cards e estados).
- Movimento: `--k-duration` (160 ms) e `--k-ease` nas transições; `--k-duration-slow` (320 ms) na gaveta. Com `prefers-reduced-motion: reduce`, os tokens de duração viram 0 ms e a sidebar, os links e o skeleton perdem a animação.
- Camadas: `--k-z-header` (50) para a topbar do mobile; `--k-z-modal` (70) para a gaveta; `--k-z-modal - 1` para o fundo da gaveta.

### Tipografia (usada de fato)

| Uso | Família | Tamanho e peso |
|---|---|---|
| Corpo, tabelas, formulários | `--k-font-sans` (pilha de sistema: `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto`) | 0,875 a 0,9 rem; `text-sm` |
| Título de página (`h1.kp-page-title`) | `var(--k-font-serif, serif)` | `clamp(1.75rem, 4vw, 2.25rem)`, peso 600, letter-spacing -0,01em |
| Títulos de seção e de card | sans | 1 rem, peso 600 (classe Tailwind `text-base font-semibold`) |
| Título de estado (`.pt-state-title`) | sans | 0,95 rem, peso 600 |
| Breadcrumb, selo de status, identificador de cópia | `--k-font-mono` | 0,7 rem / 11 px, caixa alta, letter-spacing 0,12em |
| Rótulo do produto na sidebar | sans | 0,75 rem, caixa alta, letter-spacing 0,14em |

Ponto de atenção: `--k-font-serif` não está definido em `tokens.css` nem em `styles.css`. A variável existente é `--font-serif` (Tailwind, `styles.css` linha 25). Por isso o título do portal cai no `serif` genérico, enquanto as páginas públicas (`Login`, `Legal`, `NotFound`, `CheckoutResult`) usam a pilha `Iowan Old Style`/`Palatino`. Correção pendente: apontar `.kp-page-title` para `var(--font-serif)` ou definir `--k-font-serif`.

## Princípios

1. **Sem dado inventado.** Cada valor exibido vem de uma resposta da API ou do `entitlement` já carregado. Quando falta dado, a tela diz que falta. Exemplo: em Configurações, o e-mail aparece como "Indisponível nesta sessão" porque o endpoint de perfil não existe.
2. **Todo recurso sem backend mostra "Em preparação".** `UnavailableCard` é o padrão para isso, com selo "Indisponível" e texto "Este recurso ainda não está disponível. Não há data definida para liberação." Não há prazo prometido.
3. **Quatro estados por dado remoto.** Cada leitura tem:
   - **loading**: `PortalState variant="loading"` com skeleton, `role="status"`, `aria-busy`.
   - **vazio**: `PortalState variant="empty"` (ex.: "Nenhuma cópia gerada ainda").
   - **erro**: `PortalState variant="unavailable"` quando a leitura falha (404, 503, rede). A variante `error` existe no componente (`role="alert"`, borda vinho→vermelha), mas nenhuma página a usa hoje.
   - **indisponível**: texto ou `UnavailableCard` quando o recurso não existe.
   Erro de autenticação (401) não vira estado de tela: limpa a sessão e redireciona para `/entrar` com aviso.
4. **Erro de ação é anunciado.** Ações (baixar, abrir gerenciamento) usam `role="alert"` ou `role="status"` no lugar da ação, com texto curto em português e sem mensagem crua do provedor.
5. **Ação sensível tem um caminho só.** Gerenciar assinatura abre o portal da Stripe por URL devolvida pela API (`https://` obrigatório no front). Lifetime não tem esse botão.
6. **Sem envio de dado ao cliente que não seja dele.** Todas as rotas `/me/*` usam o Bearer da sessão. O download não tem link público; o ZIP é buscado com o token e salvo como blob.

## Responsividade

Breakpoint do shell: **899 px / 900 px** (`portal.css`).

- **≥ 900 px:** grid de duas colunas, sidebar fixa com `17rem` e `height: 100vh`, `overflow-y: auto`. Conteúdo com `max-width: 64rem`.
- **≤ 899 px:** uma coluna. Topbar sticky com botão "Menu". A sidebar vira gaveta: `position: fixed`, largura `min(18rem, 85vw)`, fora da tela com `transform` e `visibility: hidden` quando fechada.
- Padding do conteúdo: `clamp(1.5rem, 4vw, 3rem)`.
- Grades de definição (`dl`) e de tabela: `dl` usa `sm:grid-cols-[max-content_1fr]` (≥ 640 px do Tailwind); tabelas ficam em `overflow-x-auto`.

Os dois limiares são diferentes (640 px nas listas, 900 px no shell). Isso é intencional até agora, não foi decidido.

## Acessibilidade

Implementado:
- **Skip link** "Ir para o conteúdo" (`.skip-link`) apontando para `#portal-conteudo`. Aparece no foco.
- **Foco no conteúdo a cada troca de rota**: `<main tabIndex={-1}>` recebe `focus({ preventScroll: true })` quando `pathname` muda, e a página sobe ao topo.
- **Navegação**: `<nav aria-label="Portal do cliente">`. O link ativo recebe `aria-current="page"` pelo `NavLink`; `end` só na rota `/conta` para não marcar a visão geral em todas as subrotas.
- **Trilha de navegação**: `<nav aria-label="Trilha de navegação">` com `aria-current="page"` no último item.
- **Gaveta (mobile)**: botão "Menu" com `aria-expanded` e `aria-controls="portal-sidebar"`. Ao abrir, o foco vai para o primeiro link da sidebar. `Escape` fecha e devolve o foco ao botão. Clicar em um link ou no fundo fecha. O fundo tem `aria-hidden`.
- **Estados**: `role="status"` (loading, avisos neutros), `role="alert"` (falha de ação), `aria-busy` no loading.
- **Tabelas**: `<caption class="sr-only">` e `th scope="col"`.
- **Movimento reduzido**: transições da sidebar e dos links e animação do skeleton desativadas.

Limitações observadas (não corrigidas):
- A gaveta **não tem armadilha de foco**: com ela aberta, Tab sai para o conteúdo atrás. Só `Escape` e clique fora fecham.
- A gaveta **não tem `role="dialog"` nem `aria-modal`**. Ela é tratada como região de navegação, o que é aceitável para um menu, mas difere de um diálogo.
- Estado `error` do `PortalState` não é usado; falhas caem em `unavailable`.

## Fora deste documento

Layout da landing, fluxo de checkout e login por link mágico são de outras fases e não estão descritos aqui.


## Documentos relacionados (2026-12-09)

Design system do portal (paleta, tokens, fontes, CSP, movimento): [CUSTOMER_PORTAL_DESIGN_SYSTEM.md](CUSTOMER_PORTAL_DESIGN_SYSTEM.md).
