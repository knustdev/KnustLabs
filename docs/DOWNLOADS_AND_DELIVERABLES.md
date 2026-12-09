# Downloads e entregáveis

Atualizado: 2026-12-09. Página: `/conta/downloads` (`apps/web/src/portal/pages/Downloads.tsx`). API: `apps/api/src/account.ts`. Contratos: [CUSTOMER_PORTAL_BACKEND_CONTRACTS.md](CUSTOMER_PORTAL_BACKEND_CONTRACTS.md) (A2, A5, A7, B7) e [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md).

## 1. Artefato único real

Existe um só entregável: o **ZIP personalizado por cópia**.

- `GET /me/download` exige acesso ativo (assinatura ou compra vitalícia). Sem acesso: 403 `no_access`.
- Cada download gera uma cópia nova com ID próprio (`newCopyId`), grava em `setup_copies` e devolve `Setup-Knust-<id>.zip` com `cache-control: no-store`.
- O conteúdo é personalizado (`personalize`): ID da cópia, titular (e-mail) e data entram nos arquivos; é a **marca d'água** de rastreio. O TUTORIAL.md diz que a cópia é marcada com o nome do titular.
- **Limite: 5 cópias por 24 h** por e-mail (429 `download_limit`) e 10 requisições por minuto na rota.
- Conteúdo do ZIP (texto exibido na página): `claude/`, `codex/`, `compartilhado/`, `nucleo/`, `instalar.mjs`, TUTORIAL.md, LICENCA.md, TITULAR.md.
- O front baixa o arquivo com o token (`fetch` + Blob) e dispara o salvamento local. Não existe URL pública do arquivo.

## 2. Categorias da página

| Cat. | Nome | Estado |
|---|---|---|
| A | Arquivo principal | **Implementado**: ZIP personalizado, botão com estados (iniciando, baixando, erro por causa) |
| B | Instalação e configuração | Vazia: "Nenhum arquivo publicado nesta categoria." |
| C | Documentação | Vazia. TUTORIAL, LICENCA e TITULAR vão dentro do ZIP (categoria A) |
| D | Recursos adicionais | Vazia |
| - | Atualizações | "Nenhuma nova versão publicada." |
| - | Histórico de downloads | **Implementado**: ID da cópia, plano, data (até 50, `GET /me/downloads`) |

Sem backend de arquivos, B, C e D só passam a existir com a tabela de entregáveis proposta em [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md) (`GET /me/deliverables`).

## 3. SHA-256

- **Não existe hash estático.** Cada cópia é personalizada, então cada ZIP tem hash diferente. Publicar um hash fixo no portal seria falso.
- O hash precisa vir da API, por cópia: a API calcula o SHA-256 dos bytes enviados e grava na cópia (`sha256` em `/me/downloads`, e idealmente no cabeçalho `x-content-sha256` do download).
- Estado atual: a página aceita `sha256` opcional (validado por `/^[a-f0-9]{64}$/i`) e mostra o hash da cópia mais recente com botão "Copiar SHA-256" e comandos de verificação (`Get-FileHash -Algorithm SHA256 <arquivo>`, `sha256sum <arquivo>`). Como a API não envia o campo, hoje aparece "SHA-256: aguardando publicação pela API."

## 4. Versionamento (pendente)

- `PRODUCT_VERSION` é `null` em `content/product.ts` e a página mostra "Aguardando publicação pela API".
- Decisão do dono pendente: versão oficial e esquema (por exemplo, `AAAA.MM.N` ou semver). Ver [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md), seção 4.
- A API precisa gravar a versão do template em cada cópia (`version`) e expor changelog. Sem isso, "Atualizações" fica vazio.

## 5. Segurança

- Sem URL pública nem link assinado de longa vida. O download exige sessão Supabase com e-mail confirmado e acesso ativo, checado a cada chamada.
- Limite diário e limite por minuto contra extração em massa.
- Marca d'água por cópia permite rastrear vazamento até o titular.
- `no-store` evita cache do arquivo em proxy e navegador.
- Não exponha IDs da Stripe (a API já não expõe).
- Arquivos novos (categorias B a D) devem seguir o mesmo modelo: bucket privado e URL assinada de curta duração gerada por rota autenticada, nunca arquivo em `apps/web/public/`.

## 6. Pendências

- Hash e versão por cópia (API).
- Tabela e rota de entregáveis B a D (API).
- Decisão do nome oficial do ZIP (Knust AI Setup ou Setup Knust).
- Download real não testado nesta fase em navegador (ver [CUSTOMER_PORTAL_VALIDATION.md](CUSTOMER_PORTAL_VALIDATION.md)).
