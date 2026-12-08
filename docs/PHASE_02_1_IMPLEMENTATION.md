# Phase 02.1 — Implementation

## Baseline

Medido antes de qualquer mudança da fase 02.1 (branch `feat/phase-02-1-immersive`, a partir de `feat/phase-02-landing`).

Validação: `npm run typecheck`, `npm run lint`, `npm run test` (5 arquivos, 22 testes) e `npm run build` passaram.

| Arquivo | Tamanho bruto | gzip (Vite) | gzip (`gzip -9`) |
| --- | --- | --- | --- |
| `apps/web/dist/assets/index-wYVha-iA.js` | 336.95 kB | 105.19 kB | 103.89 kB |
| `apps/web/dist/assets/index-CnyMNAPF.css` | 22.40 kB | 5.19 kB | 5.17 kB |

Fonte: saída de `vite build` (gzip do Vite) e `gzip -9` sobre os bytes em `apps/web/dist/assets`.
