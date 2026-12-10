# Portal do cliente: plano mestre

Atualizado: 2026-12-09. Estado verificado no código de `feat/session-3`.

Este documento é o índice. Detalhes ficam nos documentos abaixo; não os repita aqui.

| Tema | Documento |
|---|---|
| Rotas e chamadas de rede | [CUSTOMER_PORTAL_ROUTES.md](CUSTOMER_PORTAL_ROUTES.md) |
| Componentes e hooks | [CUSTOMER_PORTAL_COMPONENTS.md](CUSTOMER_PORTAL_COMPONENTS.md) |
| Identidade visual da fase 03 | [CUSTOMER_PORTAL_DESIGN.md](CUSTOMER_PORTAL_DESIGN.md) |
| Design system (tokens, fontes, classes) | [CUSTOMER_PORTAL_DESIGN_SYSTEM.md](CUSTOMER_PORTAL_DESIGN_SYSTEM.md) |
| Contratos de backend (A existentes, B previstos) | [CUSTOMER_PORTAL_BACKEND_CONTRACTS.md](CUSTOMER_PORTAL_BACKEND_CONTRACTS.md) |
| Contratos de API existentes e propostos | [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md) |
| Downloads e entregáveis | [DOWNLOADS_AND_DELIVERABLES.md](DOWNLOADS_AND_DELIVERABLES.md) |
| Guias de instalação | [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md) |
| Produção dos vídeos | [TUTORIAL_VIDEO_PRODUCTION.md](TUTORIAL_VIDEO_PRODUCTION.md) |
| Assistente Knust AI | [KNUST_AI_ASSISTANT.md](KNUST_AI_ASSISTANT.md) |
| Validação | [CUSTOMER_PORTAL_VALIDATION.md](CUSTOMER_PORTAL_VALIDATION.md) |
| Estado geral do projeto | [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) |

## 1. Visão

Área protegida `/conta` onde o cliente com acesso ativo baixa o Knust AI Setup, instala, aprende, consulta licença e cobrança e pede ajuda. Regra central: o portal nunca finge uma função. Sem backend, a página mostra "indisponível" ou "em preparação" (componentes `PortalState` e `UnavailableCard`).

## 2. As 10 rotas

Fonte: `apps/web/src/portal/nav.ts` (`PORTAL_NAV`). Há ainda `/conta/tutoriais/:slug` (detalhe).

| # | Rota | Item de menu |
|---|---|---|
| 1 | `/conta` | Visão geral |
| 2 | `/conta/produto` | Meu produto |
| 3 | `/conta/downloads` | Downloads |
| 4 | `/conta/instalacao` | Instalação |
| 5 | `/conta/tutoriais` | Tutoriais |
| 6 | `/conta/assistente` | Assistente IA |
| 7 | `/conta/licenca` | Minha licença |
| 8 | `/conta/assinatura` | Assinatura e cobrança |
| 9 | `/conta/suporte` | Suporte |
| 10 | `/conta/configuracoes` | Configurações |

## 3. Estado por fatia

Legenda: **Implementado** = UI e dado reais. **Parcial** = UI pronta, parte do dado vem de API inexistente. **Indisponível** = UI mostra estado vazio ou "indisponível" por falta de dependência.

| Fatia | Estado | Observação |
|---|---|---|
| Shell (sidebar recolhível, topbar, breadcrumbs, busca, gaveta mobile) | Implementado | Busca sem rede, catálogo estático (`PORTAL_SEARCH_CATALOG`). |
| Visão geral | Parcial | Status, licença, cópias, assinatura reais. "Novidades": sem comunicados (vazio). |
| Meu produto | Parcial | Conteúdo estático (`content/product.ts`). Versão `null`. Materiais complementares e atualizações: indisponíveis. |
| Downloads | Parcial | Download ZIP e histórico reais. Categorias B, C e D vazias. Versão e SHA-256: aguardando API. |
| Instalação | Implementado | Duas trilhas estáticas, progresso em `localStorage`. Ver [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md). |
| Tutoriais | Parcial | 6 tutoriais de texto estáticos. Progresso em `localStorage`. Nenhum vídeo gravado. |
| Assistente IA | Indisponível | UI pronta; backend inexistente. Ver [KNUST_AI_ASSISTANT.md](KNUST_AI_ASSISTANT.md). |
| Minha licença | Parcial | Detalhes e cópias reais. Dispositivos: sem endpoint. |
| Assinatura e cobrança | Implementado | Histórico e portal da Stripe (só assinantes). |
| Suporte | Parcial | FAQ estática. Canal de contato e chamados: indisponíveis. |
| Configurações | Parcial | Dados da conta e sessão. Troca de senha, preferências, sessões: sem endpoint. |
| Notificações (sino) | Indisponível | Painel sem itens reais. |

## 4. Decisões do dono pendentes

| # | Decisão | Bloqueia |
|---|---|---|
| 1 | Provedor de LLM e orçamento mensal do assistente | Assistente (backend) |
| 2 | Gravação real dos vídeos 01 e 02 (quem grava, quando) | Vídeos nos tutoriais |
| 3 | Dispositivos e ping no instalador (o `instalar.mjs` reporta ativação?) | Dispositivos em Minha licença |
| 4 | Canal de suporte real (e-mail, formulário, outro) | Suporte, handoff do assistente |
| 5 | Nome oficial: "Knust AI Setup" (portal) ou "Setup Knust" (pasta, TUTORIAL, nome do ZIP) | Textos, ZIP, vídeos |
| 6 | Versão oficial do pacote e esquema de versionamento | Downloads, Meu produto, atualizações |
| 7 | Fonte: manter Hanken Grotesk + Source Serif 4, ou fornecer licença de outra | Design system |

Hoje o portal usa "Knust AI Setup" e o ZIP sai como `Setup-Knust-<id>.zip`.

## 5. Dono por frente

| Frente | Dono |
|---|---|
| UI do portal (`apps/web/src/portal`) | Sessão do site |
| Texto da licença OFL junto às fontes | Sessão do site |
| Rotas `/me/*` e `/admin/*`, tabelas | Sessão da API (`apps/api`, `supabase`, `packages/validation`) |
| Decisões da seção 4 | Dono do produto |

## 6. Próximos passos (ordem sugerida)

1. Dono decide 5 e 6 (baratas, destravam textos).
2. API: metadados de download (versão e SHA-256 por cópia).
3. Dono decide 4; API: tickets.
4. Dono decide 1; API: assistente.
5. Dono grava os vídeos; publica em `apps/web/public/tutorials/`.
