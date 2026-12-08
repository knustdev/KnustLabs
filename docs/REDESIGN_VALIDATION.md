# Redesign: validação

Baseline: commit `b32f89c`. Plano: `REDESIGN_MASTERPLAN.md`. Sistema: `DESIGN_SYSTEM.md`. Log: `REDESIGN_IMPLEMENTATION.md`.

## 1. Baseline

- Commit de referência: `b32f89c` (`feat(web): customer portal /conta, password login and post-payment claim`).
- Antes do CP0, o estado de trabalho tinha alterações não commitadas em `apps/api` e `supabase`. Esses arquivos estão fora do escopo do redesenho e não devem ser tocados.
- Manifesto do holograma: `docs/holo-manifest.sha256` (36 arquivos).

## 2. Verificação da área protegida

Executar a partir da raiz do repo.

Hash do manifesto:

```
cd apps/web && sha256sum -c ../../docs/holo-manifest.sha256
```

Resultado esperado: todas as linhas `OK`.

Conteúdo sem mudança desde o baseline:

```
git diff --exit-code b32f89c -- <paths>
```

`<paths>` são os arquivos do manifesto (`src/hologram/`, componentes e libs listados em `REDESIGN_MASTERPLAN.md`, seção 5, `public/models/head.glb`). Código de saída 0 esperado.

Nota: `docs/holo-manifest.sha256` é novo e ainda não está no git. O hash final é registrado no CP6.

## 3. Comandos de qualidade

Executar no CP e no CP6. Usar os comandos definidos no projeto (typecheck, lint, test, build).

| Comando | CP0 | CP1 | CP2 | CP3 | CP4 | CP5 | CP6 |
|---------|-----|-----|-----|-----|-----|-----|-----|
| typecheck | | | | | | | |
| lint | | | | | | | |
| test (unitário e componentes) | | | | | | | |
| test (SSR) | | | | | | | |
| test (browser) | | | | | | | |
| build | | | | | | | |
| `sha256sum -c` | | | | | | | |
| `git diff --exit-code b32f89c` (holograma) | | | | | | | |

Preencher com `verde` ou `vermelho` e o SHA testado.

## 4. Gates por checkpoint

| CP | Gate | Resultado | SHA | Observação |
|----|------|-----------|-----|------------|
| CP0 | Manifesto gerado e verificado; docs revisados | | | |
| CP1 | Visual neutro; tokens carregados; `@theme` sem regressão | | | |
| CP2 | Testes dos primitivos verdes; `buttonClasses` com classes exigidas | | | |
| CP3 | Copy inalterada; testes SSR e browser verdes | | | |
| CP4 | Ids `#hero-visual`, `#conteudo` e de seção presentes; NAV inalterado | | | |
| CP5 | `usePortalData` e `lib/` sem diff | | | |
| CP6 | Playwright verde nas seis larguras; hash final; CSS morto removido | | | |

## 5. Viewports (Playwright, CP6)

Verificar em cada largura: overflow horizontal, contraste, navegação por teclado, console sem erro.

| Largura (px) | Página | Overflow | Contraste | Teclado | Console | Resultado |
|--------------|--------|----------|-----------|---------|---------|-----------|
| 360 | Landing | | | | | |
| 360 | Portal `/conta` | | | | | |
| 390 | Landing | | | | | |
| 390 | Portal `/conta` | | | | | |
| 768 | Landing | | | | | |
| 768 | Portal `/conta` | | | | | |
| 1024 | Landing | | | | | |
| 1024 | Portal `/conta` | | | | | |
| 1440 | Landing | | | | | |
| 1440 | Portal `/conta` | | | | | |
| 1920 | Landing | | | | | |
| 1920 | Portal `/conta` | | | | | |

Páginas de apoio (Login, Legal, NotFound, Checkout, CheckoutResult): incluir linhas nas mesmas larguras quando o CP3 fechar.

Atenção: breakpoint de 640 px é usado pelos testes. Verificar o menu mobile (`#menu-mobile`) em 360 e 390.

## 6. Contraste

Verificar pares de texto e componentes de UI. Meta: 4.5:1 para texto normal, 3:1 para texto grande e componentes.

| Texto | Fundo | Razão medida | Meta | Resultado | Observação |
|-------|-------|--------------|------|-----------|------------|
| `#171717` | `#F7F6F3` | | 4.5:1 | | |
| `#65615F` | `#F7F6F3` | ~5.8:1 (estimado) | 4.5:1 | | Aprovado |
| `#65615F` | `#E8E4E0` | ~4.9:1 (estimado) | 4.5:1 | | Evitar texto pequeno |
| `#FFFFFF` | `#721C2D` | | 4.5:1 | | CTA primário |
| `#721C2D` | `#FFFFFF` | | 4.5:1 | | Texto de sinal |
| `#FFFFFF` | `#4B101D` | | 4.5:1 | | Hover e pressed |
| Foco (`#721C2D`) | `#FFFFFF` | | 3:1 | | Anel de foco |

Razões marcadas "estimado" devem ser medidas no CP1.

## 7. Console

Registrar erros e avisos por página. Meta: zero erro. Avisos de CSP são falha.

| Página | Erros | Avisos | CSP | Observação |
|--------|-------|--------|-----|------------|
| Landing | | | | |
| Portal `/conta` | | | | |
| Login `/entrar` | | | | |
| Legal | | | | |
| NotFound | | | | |
| Checkout | | | | |
| CheckoutResult | | | | |

## 8. Testes de regressão conhecidos

| Teste | Dependência | Ação |
|-------|-------------|------|
| SSR com texto | Copy congelada | Não alterar texto |
| `Header.browser.test` | Texto "Ver planos" | Manter texto |
| Seletores | `nav[aria-label=Principal]`, `#menu-mobile` | Manter atributos |
| Breakpoint | 640 px | Manter |
| `csp.test` | Sem `<style>`, `dangerouslySetInnerHTML`, `setAttribute('style')` | Manter |
| Button | Classes `bg-accent`, `px-5`, `border-line`, `px-7`, `w-full`, `opacity-0` | Manter |

## 9. Critério de aceite final

- Todos os gates da seção 4 verdes no SHA final.
- Tabelas das seções 3, 5, 6 e 7 preenchidas.
- `sha256sum -c` e `git diff --exit-code b32f89c` verdes para o holograma.
- Nenhum arquivo fora de `apps/web` e `docs/` alterado, exceto o que o plano autorizar.
- Teste obrigatório não executado não conta como aprovado.
