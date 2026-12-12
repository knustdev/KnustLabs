# Linha de base de performance (Fatia 0)

Medida antes de qualquer otimização (issue knustdev/KnustLabs#6). Só documentação: nenhum código de produto mudou.

Base: `main` @ `a05ac8c` (o commit `a05ac8c` só adiciona `docs/INTERNAL_AREA_AUDIT_AND_PROMPT.md`; o código é o de `2cd2d83`).

## 1. Ambiente

| Item | Valor |
|---|---|
| SO | Windows 11 Home 10.0.26300, x64 |
| Node | v26.14.0 |
| npm | 11.21.3 |
| Vite | 8.4.1 |
| Playwright (pacote) | 1.65.2 |
| Navegador | Chromium 1255 do Playwright, já instalado (não foi preciso `npx playwright install`) |
| Viewport de runtime | 1440 x 900 |
| Build servido | `dist/` gerado pelo comando abaixo, servido por `vite preview` em `http://localhost:4173` |

Comandos (a partir da raiz do monorepo, na worktree):

```
npm run build -w @knust/web
npm run typecheck
npm run lint
VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=test npm test
npm run preview -w @knust/web -- --port 4173 --strictPort
```

As variáveis de `npm test` foram passadas só no ambiente do comando. Nenhum `.env` foi criado ou lido.

## 2. Bundle (`npm run build -w @knust/web`)

Build concluiu sem erro (`tsc` + `vite build`, 545 ms).

| Artefato | Tamanho | gzip | Referência (2cd2d83) |
|---|---|---|---|
| `index-*.js` (landing + portal + checkout) | 528,30 kB | 159,32 kB | 531,9 kB / 160,2 kB |
| `index-*.css` | 159,01 kB | 28,83 kB | 159 kB / 28,8 kB |
| `three.core-*.js` (lazy) | 219,30 kB | 57,71 kB | 219 / 58 kB |
| `three.module-*.js` (lazy) | 352,36 kB | 84,24 kB | 352 / 84 kB |
| `HoloFace-*.js` (lazy) | 23,77 kB | 8,43 kB | 24 / 8 kB |
| `headModel-*.js` (lazy) | 47,25 kB | 13,94 kB | 47 / 14 kB |
| `globeScene-*.js` (lazy) | 3,83 kB | 1,91 kB | 4 / 2 kB |
| `index.html` | 1,90 kB | 0,83 kB | n/d |

O JS principal ficou 3,6 kB menor que a referência. O código é o mesmo entre as duas bases; a causa não foi investigada.

## 3. Suíte

| Comando | Resultado |
|---|---|
| `npm run typecheck` | passou (4 pacotes: api, web, shared, validation), sem erro |
| `npm run lint` | passou, sem saída de erro |
| `npm test` (com variáveis de auth no comando) | passou: 83 arquivos passaram, 1 pulado (84); 695 testes passaram, 7 pulados (702). Sem falha pré-existente. |

Nenhuma falha pré-existente. Nada foi corrigido.

## 4. Runtime

Método: `vite preview` do build acima. Playwright com Chromium, contexto novo por execução (cache desativado via CDP), 5 execuções por condição, valor reportado = mediana. Script de medição fora do repo (pasta de scratchpad da sessão). Métricas: LCP e CLS via `PerformanceObserver` (CLS sem `hadRecentInput`), TTFB = `responseStart` da navegação, load = `loadEventEnd`, bytes = soma de `transferSize` da navegação e dos recursos. Espera de 2,5 s após `load` antes de ler as métricas.

Throttle de rede (CDP `Network.emulateNetworkConditions`):
- Fast 3G: latência 562,5 ms, download 1,6 Mbps, upload 0,75 Mbps.
- Fast 4G: latência 20 ms, download 4 Mbps, upload 3 Mbps.

CPU 4x: `Emulation.setCPUThrottlingRate` com rate 4.

### Medianas (5 execuções)

| Condição | Rota | LCP (ms) | CLS | TTFB (ms) | Load (ms) | Bytes transferidos |
|---|---|---|---|---|---|---|
| Sem throttle | `/` | 1052 | 0 | 2,9 | 57 | 490,4 kB |
| Sem throttle | `/entrar` | 96 | 0 | 3,1 | 53 | 346,7 kB |
| CPU 4x | `/` | 1452 | 0 | 2,7 | 158 | 490,4 kB |
| CPU 4x | `/entrar` | 304 | 0 | 2,8 | 157 | 346,7 kB |
| CPU 4x + Fast 3G | `/` | 4244 | 0 | 563,8 | 2974 | 490,4 kB |
| CPU 4x + Fast 3G | `/entrar` | 3104 | 0 | 563,7 | 2972 | 346,7 kB |
| CPU 4x + Fast 4G | `/` | 2284 | 0 | 21,5 | 903 | 490,4 kB |
| CPU 4x + Fast 4G | `/entrar` | 1028 | 0 | 21,2 | 895 | 346,7 kB |

LCP por execução (ms), para ver a dispersão:
- Sem throttle `/`: 1200, 1052, 1004, 1080, 1000. Sem throttle `/entrar`: 100, 96, 96, 92, 92.
- CPU 4x `/`: 1456, 1456, 1436, 1436, 1452. CPU 4x `/entrar`: 292, 304, 304, 300, 304.
- CPU 4x + Fast 3G `/`: 4224, 4244, 4252, 4240, 4268. `/entrar`: 3076, 3104, 3104, 3104, 3128.
- CPU 4x + Fast 4G `/`: 2284, 2260, 2300, 2288, 2244. `/entrar`: 1040, 1028, 1020, 1036, 1028.

Os valores de LCP em `/entrar` sem throttle (cerca de 96 ms) são baixos. Provavelmente o maior elemento é renderizado logo no primeiro paint. Não foi validado visualmente.

### Não medido

- `/conta`, `/conta/downloads`, `/conta/assinatura`: [não medido: exige sessão/API; medir na Fatia 6 com API local e conta de teste]. Não foram usadas credenciais reais nem a API de produção.
- INP: [não medido: exige interação]. Nenhum clique de navegação foi medido nesta fatia.

## 5. Referência: fatias F1-F9 (diagnóstico §5 da auditoria)

- F1: `getMe`/`openPortal` convertem 404, 503, 500, rede e JSON inválido em `null` ("indisponível").
- F2: assistente chama endpoints inexistentes; 404 vira "indisponível".
- F3: `vercel.json` reescreve só 8 rotas; rota nova cai em `index.html`.
- F4: falha de `/me/license` derruba os cards Licença e Cópias 24 h juntos.
- F5: 503/500 sem env Supabase, tabela ou `template.json` viram "indisponível".
- F6: placeholders sem backend (Comunicados, Materiais, Chamados, Notificações, Conta, Dispositivos).
- F7: sem cache; Overview faz 4-5 requisições sobrepostas.
- F8: e-mail do rodapé da sidebar nunca preenchido (`PortalShell.tsx:127`).
- F9: preview chama a API de produção (rewrites fixos em `vercel.json`). [premissa a confirmar]

## 6. Limitações

- Medição local em um único host Windows, com `vite preview`. Não representa a Vercel.
- Rede simulada pelo CDP, não rede real. Fast 3G/4G são perfis aproximados.
- Cinco execuções por condição: a dispersão é pequena, mas a amostra é curta.
- TTFB local é próximo de zero e não reflete latência de produção.
