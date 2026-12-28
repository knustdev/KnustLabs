# Área do cliente: rotas, páginas e dados

Atualizado: 2026-12-08. Fonte: `apps/web/src/main.tsx` (rotas), `apps/web/src/portal/nav.ts` (menu), `apps/web/src/portal/pages/*.tsx` (páginas) e `apps/web/src/lib/account.ts` (chamadas). Contratos completos em `CUSTOMER_PORTAL_BACKEND_CONTRACTS.md`.

## Guarda de sessão (todas as rotas `/conta/*`)

`PortalShell` monta `PortalDataProvider`, que roda uma vez por montagem:

1. Se o hash traz erro do Supabase (`parseAuthError`), limpa o hash e vai para `/entrar` com `notice: 'link'`.
2. Se o hash traz `access_token` (`parseAuthHash`), grava a sessão em `sessionStorage` (`knust.session`) e limpa o hash.
3. Sem sessão válida (ausente ou expirada), vai para `/entrar` com `notice: 'session'`.
4. Com sessão, chama `GET /me/entitlement` uma vez. Resultado:
   - `unauthorized` (401): limpa a sessão e vai para `/entrar` com `notice: 'session'`.
   - objeto: `status = 'ready'`.
   - `null` (404, 503, rede): `status = 'unavailable'`.
5. Enquanto isso, `status = 'loading'`. Sem sessão, o provider não renderiza filhos.

O `entitlement` e o `status` ficam no contexto e são lidos pelas páginas via `usePortalData()`. Páginas que precisam de dados extras usam `useRemote(loader, token)`.

## Tabela de rotas

Todas as rotas são filhas de `/conta` no `createBrowserRouter`. Item de menu e rota batem um a um.

| Rota | Item de menu | Página | Dados (origem) | Ações | Estados |
|---|---|---|---|---|---|
| `/conta` (index) | Visão geral | `Overview` | `entitlement` do provider | Gerenciar assinatura (só `kind === 'subscription'`) → `POST /billing/portal`; "Ver planos" (sem acesso) → `/checkout?plano=anual`; Sair | loading: "Carregando…"; unavailable: texto de indisponibilidade; ativo: plano, tipo e data; sem acesso: texto; falha ao abrir portal: `role="alert"` |
| `/conta/produto` | Meu produto | `Product` | `entitlement` do provider | link para `/conta/downloads` | loading: `PortalState` loading; unavailable: "Produto indisponível"; sem acesso: "Sem acesso ativo"; ativo: cartão com plano. Seções "Materiais complementares" e "Atualizações": sempre `UnavailableCard` |
| `/conta/downloads` | Downloads | `Downloads` | `entitlement` do provider; `GET /me/downloads` (`useRemote`); `GET /me/download` (ação) | Baixar: ZIP personalizado via blob | Pacote: loading / unavailable / sem acesso / ativo com botão e feedback (sucesso ou erro por motivo). "Cópias geradas": loading / unavailable / vazio / tabela (ID, plano, data). "Histórico de versões": `UnavailableCard` |
| `/conta/tutoriais` | Tutoriais | `Tutorials` | nenhum (estático) | nenhuma | `UnavailableCard` "Nenhum tutorial publicado ainda" |
| `/conta/licenca` | Minha licença | `License` | `entitlement` do provider; `GET /me/license` (`useRemote`) | Copiar ID da última cópia (clipboard) | Status de acesso (texto). Detalhes: loading / unavailable / `dl` com status, plano, tipo, validade ou renovação, licenciado para, última cópia, downloads em 24 h de 5. "Dispositivos": `UnavailableCard` |
| `/conta/assinatura` | Assinatura e cobrança | `Billing` | `entitlement` do provider; `GET /me/payments` (`useRemote`); `POST /billing/portal` | Gerenciar assinatura (só assinatura) | sem `entitlement`: loading / unavailable; sem acesso: vazio com link "Ver planos" (`/#planos`) + histórico; ativo: `dl` com plano, modalidade, status, cobrança ou acesso até; histórico: loading / unavailable (texto sobre a Stripe) / vazio / tabela (plano, tipo, status com "Reembolsado" e "Contestado", data) |
| `/conta/suporte` | Suporte | `Support` | nenhum (estático) | nenhuma; a página não envia mensagem | `UnavailableCard` "Solicitações de suporte" |
| `/conta/configuracoes` | Configurações | `Settings` | `usePortalData()` (só `logout`) | Sair | E-mail: "Indisponível nesta sessão" (sem endpoint de perfil). `UnavailableCard`: "Alterar senha", "Notificações", "Sessões ativas" |

Observações:
- `NotificationsPanel` existe em `portal/components/` mas não é usado por nenhuma página. A seção "Notificações" de Configurações é um `UnavailableCard`.
- Não há rota de `/conta` com parâmetro (ex.: `/conta/licenca/:id`). Não há detalhe de cópia nem de pagamento.
- Rotas fora de `/conta` que o portal usa: `/entrar` (login e avisos), `/checkout?plano=anual`, `/setup#planos` (landing). `/checkout/sucesso` e `/checkout/cancelado` não são do portal.

## Menu lateral

`PORTAL_NAV` em `nav.ts`, na ordem: Visão geral, Meu produto, Downloads, Tutoriais, Minha licença, Assinatura e cobrança, Suporte, Configurações. Cada item tem um ícone SVG de 24×24 em traço.

## Chamadas de rede por rota

| Chamada | Rotas que disparam | Quando |
|---|---|---|
| `GET /me/entitlement` | todas `/conta/*` | uma vez por montagem do shell |
| `POST /billing/portal` | `/conta`, `/conta/assinatura` | clique em "Gerenciar assinatura" |
| `GET /me/downloads` | `/conta/downloads` | ao montar a página |
| `GET /me/download` | `/conta/downloads` | clique em "Baixar" |
| `GET /me/license` | `/conta/licenca` | ao montar a página |
| `GET /me/payments` | `/conta/assinatura` | ao montar a página |

Não há chamada em `/conta/produto`, `/conta/tutoriais`, `/conta/suporte` nem `/conta/configuracoes`.

## Pontos de atenção

- `/conta/licenca` e `/conta/downloads` disparam o `GET` ao montar, mesmo quando o acesso está inativo. O backend responde os dados (ou `active: false`); a tela decide o que mostrar.
- Em `Downloads`, a lista de cópias é carregada mesmo sem acesso ativo. A tabela mostra vazio ou os dados existentes.
- Erros de `useRemote` que não são 401 viram `unavailable`; a página mostra o estado sem detalhe do erro.


## Documentos relacionados (2026-12-09)

Plano mestre das 10 rotas: [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md). Downloads: [DOWNLOADS_AND_DELIVERABLES.md](DOWNLOADS_AND_DELIVERABLES.md). Instalação: [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md). Assistente: [KNUST_AI_ASSISTANT.md](KNUST_AI_ASSISTANT.md). Rewrites por rota nova: [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md), seção 5.
