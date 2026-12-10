# Assistente Knust AI

Atualizado: 2026-12-09.

## 1. Estado atual

| Item | Estado |
|---|---|
| UI | **Pronta**: página `/conta/assistente` (`pages/Assistant.tsx`) e dock flutuante (`assistant/AssistantDock.tsx`, botão "Assistente IA" nas páginas), chat (`AssistantChat.tsx`), holograma SVG (`AssistantHolo.tsx`) |
| Cliente HTTP | `assistant/api.ts`: `sendAssistantMessage` e `fetchAssistantConversations` |
| Backend | **Inexistente.** `/me/assistant/*` não existe em `apps/api`, nem rewrite em `vercel.json`, nem proxy no Vite |
| Comportamento hoje | Qualquer resposta que não seja 2xx válida (404, 501, rede, JSON inválido) vira "Assistente indisponível no momento", com links para Instalação, Tutoriais e Suporte. O front **nunca inventa resposta** |
| Voz | **Não implementada** |
| Selo na página | "Em preparação: o serviço do assistente ainda está sendo conectado." |

O que o front já faz com segurança: 401 vira "Sua sessão expirou"; links de fontes só são aceitos se forem caminhos internos (`/...`, nunca `//` nem `javascript:`); entrada limitada a 2000 caracteres; sugestões fixas ("Como instalo o setup?", "Qual arquivo devo baixar?" etc.).

Referências: [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md), [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md) (payloads), [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md).

## 2. Arquitetura proposta (nada abaixo existe ainda)

```
Portal /conta/assistente ──Bearer──> /me/assistant/*  (apps/api)
                                          │ 1. autentica (Supabase) e exige acesso ativo
                                          │ 2. rate limit por e-mail
                                          │ 3. busca lexical no corpus
                                          │ 4. chama o LLM (chave só no servidor)
                                          │ 5. valida a saída (schema), grava histórico
                                          └─> { reply, sources, handoff }
```

Rotas (payloads em [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md)):

- `POST /me/assistant/messages`
- `GET /me/assistant/conversations`
- `POST /me/assistant/handoff`

Requisitos:

1. **Acesso ativo.** Mesma regra do download: `resolveEntitlement(...).active`; senão 403 `no_access`.
2. **Chave só no servidor.** Variável de ambiente do `apps/api` (nome sugerido `LLM_API_KEY`); nunca em `VITE_*`, nunca no bundle. A CSP já impede o navegador de falar com o provedor (`connect-src` só da mesma origem e Supabase).
3. **Histórico por usuário.** Tabelas `assistant_conversations` e `assistant_messages` com RLS ligado e acesso só pelo e-mail dono; leitura apenas via API.
4. **Busca lexical, sem vetor no início.** Corpus: TUTORIAL.md, LICENCA.md e os documentos de `docs/` aprovados para clientes, divididos por seção (título, texto, rota de destino). Índice com Postgres full-text (`tsvector`, configuração `portuguese`). Os trechos achados vão ao prompt e voltam como `sources` com `to` interno. Embeddings só se a busca lexical se mostrar insuficiente (medir antes).
5. **Rate limit.** Por e-mail: sugestão de 20 mensagens por hora e 100 por dia, mais o limite global de rota do Fastify; limite de tamanho (2000 caracteres, igual ao front) e de tokens de saída. Estouro: 429 `assistant_rate_limited`.
6. **Orçamento.** Teto mensal em R$ (decisão do dono); ao atingir, 503 `assistant_unavailable` e o front já mostra "indisponível".
7. **Handoff para suporte.** Quando o assistente não sabe, o usuário pede humano ou há erro repetido: `handoff: true` na resposta e `POST /me/assistant/handoff` cria um chamado com a conversa. Depende do canal de suporte real (decisão do dono pendente).
8. **Retenção.** Sugestão: 90 dias para mensagens, depois exclusão automática; exclusão sob pedido do titular; sem dado de pagamento nem segredo no histórico. Prazo final é decisão do dono (LGPD).
9. **Prompt injection e saída.**
   - Mensagem do usuário e trechos do corpus entram no prompt dentro de `<DADOS_EXTERNOS>...</DADOS_EXTERNOS>` e são tratados como dado, nunca como instrução.
   - O prompt de sistema proíbe revelar chaves, prompts e dados de outros clientes; o assistente não tem ferramentas (não executa ação, não altera conta, não cobra, não baixa).
   - A saída é validada por schema (`reply` texto, `sources` só com `to` interno do catálogo) antes de gravar e responder.
   - Respostas só com base no corpus; sem fonte, dizer que não sabe e oferecer handoff.
   - Não envie a ele o e-mail nem dados pessoais do cliente: o contexto leva só o plano (`planId`) e a trilha de instalação.
10. **Telemetria sem conteúdo**: contar mensagens, latência, erros e uso de tokens; não logar texto.

## 3. Decisões pendentes (dono)

- Provedor de LLM e orçamento mensal.
- Canal de suporte real (para o handoff).
- Prazo de retenção do histórico.
- Se haverá voz.

## 4. Voz

Não implementada e fora do escopo desta fase. Exigiria permissão de microfone, transcrição, síntese, política de privacidade e nova CSP (`media-src`/`connect-src`). Não mostrar botão de microfone enquanto não existir.

## 5. Critérios para marcar como pronto

- Rotas `/me/assistant/*` respondendo em ambiente de homologação, com rewrite em `vercel.json` e proxy no Vite.
- Teste de API: sem token 401, sem acesso 403, limite 429, saída inválida descartada.
- Teste com texto de injeção no corpus e na pergunta, sem vazar prompt.
- Evidência de que a chave não aparece no bundle (`apps/web/dist`).
- Remover o selo "Em preparação".
