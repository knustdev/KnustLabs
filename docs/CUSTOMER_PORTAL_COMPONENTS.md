# Área do cliente: componentes e hooks

Atualizado: 2026-12-08. Fonte: `apps/web/src/portal/**` e `apps/web/src/components/StatusBadge.tsx`, `apps/web/src/components/Button.tsx`. Props conferidas no código.

## Estrutura de arquivos

```
apps/web/src/portal/
  PortalShell.tsx        shell, sidebar, gaveta mobile
  nav.ts                 itens do menu (PORTAL_NAV)
  usePortalData.tsx      provider de sessão e entitlement, hook usePortalData
  useRemote.ts           hook de leitura de um recurso /me
  portal.css             layout do shell (kp-*)
  components/            componentes reutilizáveis + components.css (pt-*, kp-crumbs)
  pages/                 uma página por rota
```

## PortalShell

Arquivo: `portal/PortalShell.tsx`. Exporta `PortalShell` e `PortalSidebar`.

**`PortalShell`** (sem props). Monta `PortalDataProvider` e, dentro dele, o frame interno. O frame:
- renderiza o link de pular conteúdo (`.skip-link`, alvo `#portal-conteudo`);
- renderiza a topbar com o botão "Menu" (visível só em ≤ 899 px);
- renderiza `PortalSidebar` com `id="portal-sidebar"`;
- renderiza o fundo da gaveta (`.kp-backdrop`) quando aberta;
- renderiza `<main id="portal-conteudo" tabIndex={-1}>` com `<Outlet />`.

Comportamento:
- a cada troca de `pathname`: fecha a gaveta, sobe o scroll para o topo e foca `<main>`;
- com a gaveta aberta: `Escape` fecha e devolve o foco ao botão "Menu"; ao abrir, foca o primeiro `.kp-link` de `#portal-sidebar`.

**`PortalSidebar`**

| Prop | Tipo | Obrigatória | Uso |
|---|---|---|---|
| `onLogout` | `() => void` | sim | botão "Sair" (`.kp-logout`) |
| `onNavigate` | `() => void` | não | chamado ao clicar em item do menu (fecha a gaveta) |
| `id` | `string` | não | id da `<aside>`, referenciado por `aria-controls` |

Renderiza: `<aside class="kp-sidebar">` com marca (`Wordmark` e o texto "Knust AI Setup"), `<nav aria-label="Portal do cliente">` com `NavLink` por item de `PORTAL_NAV` (`end` só em `/conta`), e o rodapé com "Sair".

## PortalState

Arquivo: `portal/components/PortalState.tsx`. Estados de carregamento, vazio, erro e indisponível.

| Prop | Tipo | Obrigatória | Comportamento |
|---|---|---|---|
| `variant` | `'loading' \| 'empty' \| 'error' \| 'unavailable'` | sim | define classe `pt-state-{variant}` e papel ARIA |
| `title` | `string` | sim | renderizado como `<h2 class="pt-state-title">` |
| `children` | `ReactNode` | não | corpo do estado (`.pt-state-body`) |
| `action` | `ReactNode` | não | ação (`.pt-state-action`), ex.: link "Ver planos" |

Papel ARIA: `loading` → `role="status"` + `aria-busy`; `error` → `role="alert"`; demais, sem papel. Loading mostra skeleton com `aria-hidden`.

Uso real: `loading` (várias páginas), `empty` (Downloads, Billing, Product), `unavailable` (Product, Downloads, License, Billing). `error` não tem uso.

## UnavailableCard

Arquivo: `portal/components/UnavailableCard.tsx`. Bloco padrão para recurso sem backend.

| Prop | Tipo | Padrão |
|---|---|---|
| `title` | `string` | "Em preparação" |
| `description` | `string` | "Este recurso ainda não está disponível. Não há data definida para liberação." |

Renderiza `<div class="pt-unavailable">` com `StatusBadge status="indisponivel"` e `PortalState variant="unavailable"` contendo o texto.

Uso real: Produto (2), Downloads (Histórico de versões), Tutoriais, Suporte, Licença (Dispositivos), Assinatura (histórico em erro usa texto próprio), Configurações (3).

## PageHeader

Arquivo: `portal/components/PageHeader.tsx`.

| Prop | Tipo | Obrigatória | Uso |
|---|---|---|---|
| `title` | `string` | sim | `<h1 class="kp-page-title">` |
| `description` | `string` | não | `<p class="kp-page-desc">` |
| `breadcrumb` | `Crumb[]` (`{ label: string; to?: string }`) | não | trilha em `<nav aria-label="Trilha de navegação">`; último item com `aria-current="page"`; itens com `to` (exceto o último) viram `Link` |
| `children` | `ReactNode` | não | conteúdo extra dentro do `<header>` |

Uso real: todas as páginas. Nenhuma página passa `breadcrumb` hoje.

## StatusBadge

Arquivo: `apps/web/src/components/StatusBadge.tsx` (fora de `portal/`, reutilizado pela landing).

| Prop | Tipo | Valores |
|---|---|---|
| `status` | `Availability \| 'indisponivel'` | `'disponivel'` → "Disponível"; `'indisponivel'` → "Indisponível"; `'planejado'` → "Em desenvolvimento" |

`Availability` vem de `apps/web/src/content/landing.ts` (`'disponivel' | 'planejado'`). Selo em pílula, fonte mono, caixa alta. O ponto colorido é `aria-hidden`; o texto é o rótulo.

No portal, só é usado com `'indisponivel'`, dentro de `UnavailableCard`.

## Button (reutilizado)

Arquivo: `apps/web/src/components/Button.tsx`. Usado pelas páginas do portal.

| Prop | Tipo | Padrão | Observação |
|---|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'primary'` | portal usa primary (ações) e secondary (Sair) |
| `size` | `'md' \| 'lg'` | `'md'` | |
| `fullWidth` | `boolean` | `false` | |
| `loading` | `boolean` | `false` | mantém o rótulo na árvore de acessibilidade (opacidade, não visibilidade) |

Demais props são as de `<button>`.

## NotificationsPanel (não montado)

Arquivo: `portal/components/NotificationsPanel.tsx`. Existe com teste, mas não é importado por nenhuma página.

| Prop | Tipo | Padrão |
|---|---|---|
| `items` | `NotificationItem[]` | `[]` |

`NotificationItem`: `{ id: string; type: string; title: string; date: string; read: boolean; href?: string }`.

Comportamento: lista vazia mostra "Nenhuma notificação"; cada item mostra título (link se `href`), selo "Não lida" se `read === false` e data em `pt-BR`. Só deve receber itens reais.

Estado: **não montado** em Configurações (lá está `UnavailableCard` "Notificações"). Montar depende do contrato de notificações (ver `CUSTOMER_PORTAL_BACKEND_CONTRACTS.md`, item 6).

## Hooks

### usePortalData

Arquivo: `portal/usePortalData.tsx`. Exporta `PortalDataProvider`, `usePortalData` e os tipos `PortalStatus` e `PortalData`.

```ts
type PortalStatus = 'loading' | 'ready' | 'unavailable';
interface PortalData {
  token: string;
  status: PortalStatus;
  entitlement: Entitlement | null;
  logout: () => void;
}
```

- `PortalDataProvider({ children })`: guarda de sessão, leitura do hash de login, `GET /me/entitlement` uma vez por montagem. Não renderiza filhos sem token.
- `usePortalData()`: retorna o contexto; lança erro se usado fora do provider.
- `logout()`: limpa a sessão e vai para `/` (substituindo o histórico).

### useRemote

Arquivo: `portal/useRemote.ts`.

```ts
type Remote<T> = { state: 'loading' } | { state: 'unavailable' } | { state: 'ready'; data: T };
function useRemote<T>(load: (token: string) => Promise<T | 'unauthorized' | null>, token: string): Remote<T>;
```

- `load` retorna dados, `'unauthorized'` ou `null`.
- `null` (404, 503, rede) vira `{ state: 'unavailable' }`.
- `'unauthorized'` limpa a sessão e vai para `/entrar` com `notice: 'session'`.
- Dependências do efeito: `token` e `navigate`. A função `load` deve ser estável (ex.: `fetchLicense` importada), ou o efeito não reexecuta.

Usado por: `Downloads` (`fetchDownloads`), `License` (`fetchLicense`), `Billing` (`fetchPayments`).

## Funções de dados (lib, fora de `portal/`)

Arquivo: `apps/web/src/lib/account.ts`. Usadas pelo portal; todas recebem `fetchImpl` para teste.

| Função | Retorno | Rota |
|---|---|---|
| `fetchEntitlement(token)` | `Entitlement \| 'unauthorized' \| null` | `GET /me/entitlement` |
| `fetchDownloads(token)` | `DownloadCopy[] \| 'unauthorized' \| null` | `GET /me/downloads` |
| `fetchPayments(token)` | `PaymentItem[] \| 'unauthorized' \| null` | `GET /me/payments` |
| `fetchLicense(token)` | `LicenseInfo \| 'unauthorized' \| null` | `GET /me/license` |
| `openPortal(token)` | `string \| null` (só aceita `https://`) | `POST /billing/portal` |
| `downloadSetup(token)` | `DownloadResult` (`ok` + `filename`/`blob`, ou `reason`) | `GET /me/download` |
| `planName(id)` | `string` (`mensal`→Mensal, `anual`→Anual, `vitalicio`→Vitalício, senão "Knust AI Setup") | — |
| `formatDate(iso)` | `string \| null` (pt-BR) | — |

`downloadSetup` mapeia status a motivo: 401 → `unauthorized`; 403 → `no_access`; 429 → `limit`; demais → `unavailable`; exceção → `network`. Nome do arquivo vem de `Content-Disposition`, com fallback `Setup-Knust.zip`.

Arquivo `apps/web/src/lib/auth.ts` (login e sessão, usado pelo provider): `parseAuthHash`, `parseAuthError`, `saveSession`, `getSession`, `clearSession`, `sendMagicLink`, `verifyCode`, `signInWithPassword`, `claimAccount`. Sessão em `sessionStorage` com a chave `knust.session`.

## Testes existentes

Um `*.test.tsx` ao lado de cada componente e página do portal (ex.: `PortalShell.test.tsx`, `PortalState.test.tsx`, `UnavailableCard.test.tsx`, `Downloads.test.tsx`, `License.test.tsx`, `Billing.test.tsx`). `NotificationsPanel.test.tsx` cobre o componente não montado. Não há teste de navegador do portal.


## Documentos relacionados (2026-12-09)

Tokens e classes `kp-*`/`ix-*`: [CUSTOMER_PORTAL_DESIGN_SYSTEM.md](CUSTOMER_PORTAL_DESIGN_SYSTEM.md). Componentes novos desta fase (`VideoPlayer`, `CopyCommand`, assistente) não estão detalhados acima; ver o código em `apps/web/src/portal/components` e `apps/web/src/portal/assistant`.
