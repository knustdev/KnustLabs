# Auditoria: redesign "não aparece" no site

Data: 2026-12-09. Branch: `feat/phase-02-1-immersive` (HEAD `21dfdb5`). Nenhum arquivo de código foi alterado.

## 1. Resumo
O redesign está no código, no build local e em produção. A produção (`knust-labs.vercel.app`) e o build local renderizam a mesma landing. Não achei falha de rota, build, cache ou deploy que esconda o redesign. Achei dois problemas reais de entrega, descritos abaixo.

## 2. Estado encontrado
| Item | Resultado | Status |
|---|---|---|
| Rotas | `main.tsx` liga `/` a `Landing`, `/entrar` a `Login`, `/conta` a `PortalShell`. `styles.css` importa fonts, tokens e motion. `Landing.tsx` importa `landing.css`, `landing-v2.css` e `landing-dark.css` | Confirmado |
| Servidor local | Nenhum dev server ativo nas portas 3000, 3001, 4173, 5173-5175 no início | Confirmado |
| Build | `npm run build -w @knust/web` ok. CSS `index-B5dBjljD.css` (106 KB) contém `Hanken`, `721c2d`, `kp-`, `ix-press`, `lp2-scene` | Confirmado |
| Produção | Serve `index-NpnXlnPJ.css` (135 KB). É o hash do `dist` do worktree `D:\Knust Labs-s3` (build de 09/12 05:26), não do repo principal. Contém as mesmas marcas do redesign | Confirmado |
| Navegador | Capturas de `/` em produção e local (porta 4173) são visualmente idênticas: landing vinho escura, títulos Source Serif, logo K, holograma | Confirmado |
| Service Worker | Não existe. `/sw.js` devolve o HTML do SPA (`text/html`) | Confirmado |
| Cache | HTML com `max-age=0, must-revalidate`; assets com hash | Confirmado, sem problema |
| Deploy | `vercel ls`: 15+ deploys de produção, o mais recente há 15 h; há deploys em `Error` mais antigos | Confirmado |

## 3. Problemas reais
1. **Commit não publicado (Confirmado).** `21dfdb5` e os 55 commits anteriores não estão em nenhuma branch remota. `origin/feat/phase-02-1-immersive` está em `5df2180`. `origin/main` está em `29744fc` (56 commits atrás). Se alguém olhar o GitHub ou um deploy ligado ao Git, vê o estado antigo.
2. **Produção vem do worktree s3, não do repo principal (Confirmado).** Os hashes de CSS coincidem com o `dist` de `D:\Knust Labs-s3`. O deploy usa CLI prebuilt (ver nota "Deploy Vercel no Windows com prebuilt"). O build do repo principal (`B5dBjljD`) difere do publicado (`NpnXlnPJ`). Os commits mais recentes desta branch (`b6740be`, `d26e8b2`, `21dfdb5`: interações, mono Hanken, holograma em reduced-motion) não estão provados em produção: contagens de `ix-press` e `ix-lift` coincidem, mas o hash difere.
3. **Portal só aparece com login (Provável).** `/conta` redireciona para `/entrar` sem sessão. Mudanças do portal (`kp-*`) não ficam visíveis para quem não está logado. Isso explica "nada mudou" se a revisão foi só nas páginas públicas.
4. **Mudanças recentes são sutis (Provável).** Os últimos commits adicionam hover, press, lift e animações. Em captura estática, a página é igual à anterior.

Não verificável: qual URL e qual navegador o dono usa (pode ser outro domínio, preview antigo ou localhost sem servidor).

## 4. Testes
- `npm run build -w @knust/web`: ok.
- `npm run typecheck`: ok. `npm run lint`: ok.
- `npm test`: 1ª execução, 6 falhas (arquivos de API, com o preview rodando em paralelo); 2ª execução, 64 arquivos passam, 506 testes ok, 7 pulados. Falha intermitente, causa não identificada.
- Hash do holograma: `docs/holo-manifest.sha256` não foi alterado; nenhum arquivo foi editado.

## 5. Correções feitas
Nenhuma. Não havia defeito de código ou de configuração a corrigir.

## 6. Pendências (dependem do dono)
- Autorizar push de `feat/phase-02-1-immersive` (ou merge em `main`).
- Autorizar novo deploy de produção a partir do repo principal e conferir o hash do CSS publicado contra o `dist`.
- Informar a URL exata onde o redesign "não aparece" e se estava logado.
- Decidir se o worktree s3 será mesclado antes do deploy, para não publicar um build sem os commits da branch principal.

## 8. Atualização: causa adicional confirmada
- **Confirmado:** 16 commits do portal (`ff5183f` até `8361d30`: shell v2, S0-S11, tutoriais, downloads, instalação, licença, cobrança, configurações) existiam só na branch `feat/session-3` (worktree `D:\Knust Labs-s3`). A branch `feat/phase-02-1-immersive`, servida a partir de `D:\Knust Labs`, não os continha.
- **Correção:** `git merge feat/session-3` na branch de trabalho (commit `1057ebe`), sem conflitos e sem push.
- **Validação pós-merge:** typecheck ok, lint ok, 659 testes ok (7 pulados), manifesto do holograma intacto, build ok. CSS novo `index-CfTTAaAN.css` com 243 classes `kp-*` distintas.
- **Pendente:** push, deploy de produção e conferência visual do portal logado (exige sessão).

## 7. Capturas
Em `C:\Users\ryanz\AppData\Local\Temp\claude\s\697497110303\scratchpad\`: `prod-home.png`, `local-home.png`, `prod-entrar.png`, `local-entrar.png`, `prod-conta.png`, `local-conta.png`.
