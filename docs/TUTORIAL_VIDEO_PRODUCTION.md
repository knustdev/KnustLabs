# Produção dos vídeos de tutorial

Atualizado: 2026-12-09.

> **Nenhum MP4 foi produzido.** Nenhum arquivo de vídeo existe no repositório. Os tutoriais `instalar-com-claude-code` e `instalar-com-codex` mostram o rótulo "Vídeo em produção — ainda não publicado" (`PLANNED_VIDEO_LABEL`, `PLANNED_VIDEOS` em `apps/web/src/portal/content/tutorials.ts`). Este documento é só o roteiro para gravar.

Regras de ouro:

1. **Só telas reais do portal** (`/conta/downloads`, `/conta/instalacao`, `/conta/tutoriais/...`).
2. **Só comandos reais** do TUTORIAL (`C:\Users\ryanz\Downloads\Setup Knust\TUTORIAL.md`), copiados da trilha em `content/install.ts`. Ver [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md).
3. **Nenhuma instalação simulada.** Cenas de terminal marcadas **[GRAVAÇÃO REAL DO DONO]** só entram com a execução verdadeira, na máquina do dono, com a saída que o instalador de fato imprimir. A narração não descreve saída que ninguém viu: ela descreve a ação e manda o espectador conferir a própria tela.
4. Sem dados pessoais na tela: use conta de teste, oculte e-mail real, ID de cópia e caminhos com nome de usuário.
5. Nome do produto: use o nome que o dono decidir (Knust AI Setup ou Setup Knust). Os roteiros abaixo usam "Knust AI Setup", como a página, e citam "Setup Knust" onde o comando ou a pasta usa esse nome.

Páginas relacionadas: [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md), [DOWNLOADS_AND_DELIVERABLES.md](DOWNLOADS_AND_DELIVERABLES.md).

---

## Vídeo 01: baixar e instalar com Claude Code

Duração alvo: 3 min (faixa 2 a 4). Formato: 1920x1080, 30 fps, tela cheia, sem rosto.
Tutorial associado: `/conta/tutoriais/instalar-com-claude-code`.

### Storyboard e cenas

| Cena | Tempo | Tela | Gravação | Comando ou ação |
|---|---|---|---|---|
| 1 | 0:00-0:15 | Portal logado em `/conta` (Visão geral) | Portal (reproduzível) | Mostrar menu lateral |
| 2 | 0:15-0:40 | `/conta/downloads`, bloco "A. Arquivo principal" | Portal | Mostrar limite de 5 cópias por dia e requisitos |
| 3 | 0:40-1:00 | Clicar em "Baixar" | **[GRAVAÇÃO REAL DO DONO]** | Download real do ZIP; extrair em uma pasta |
| 4 | 1:00-1:25 | `/conta/instalacao`, aba Claude Code, passo "Pré-requisitos" | Portal | Copiar `node --version` |
| 5 | 1:25-1:45 | Terminal PowerShell | **[GRAVAÇÃO REAL DO DONO]** | `node --version`; `gh auth login` se necessário |
| 6 | 1:45-2:15 | Terminal na pasta extraída | **[GRAVAÇÃO REAL DO DONO]** | `node instalar.mjs claude`; digitar ACEITO quando o instalador pedir |
| 7 | 2:15-2:40 | Claude Code | **[GRAVAÇÃO REAL DO DONO]** | `/model`; `/agents` |
| 8 | 2:40-3:00 | `/conta/instalacao` e `/conta/suporte` | Portal | Mostrar "Desfazer" e o link do Assistente; encerramento |

Plugins (`/plugin marketplace add mksglu/context-mode` e as demais linhas) ficam fora do vídeo 01 para caber em 4 min. A narração aponta para o passo "Configuração inicial" da página.

### Narração (pt-BR) e legendas

Texto lido pelo narrador, na ordem das cenas. Cada bloco é uma cena.

1. "Este é o seu portal do Knust AI Setup. Nesta aula você vai baixar o pacote e instalar no Claude Code."
2. "Abra Downloads. Em Arquivo principal está a sua cópia personalizada. Cada cópia leva o seu nome e um identificador. Você pode baixar até cinco cópias por dia."
3. "Clique em Baixar. Quando o arquivo terminar, extraia o ZIP em uma pasta de sua escolha."
4. "Agora abra Instalação e escolha a aba Claude Code. O primeiro passo pede Node.js 20 ou superior."
5. "No terminal, rode node --version e confira a versão. Se o GitHub CLI ainda não estiver conectado, rode gh auth login."
6. "Feche o Claude Code e o Codex. Abra o terminal na pasta extraída, a que contém o arquivo instalar.mjs, e rode node instalar.mjs claude. O instalador mostra a licença. Para continuar, digite ACEITO. Sem o aceite ele não instala nada."
7. "Abra o Claude Code. Rode o comando /model e confira o modelo indicado no tutorial. Depois rode /agents e confira se os agentes knust aparecem."
8. "Se algo não sair como esperado, a página de Instalação tem a seção Desfazer, e o Assistente e o Suporte estão no menu. Até a próxima aula."

Legendas: arquivo `video-01.pt-BR.vtt` (WebVTT). Os tempos abaixo são **estimativas do roteiro** e precisam ser reajustados sobre a gravação final.

```vtt
WEBVTT

00:00:00.000 --> 00:00:07.000
Este é o seu portal do Knust AI Setup.

00:00:07.000 --> 00:00:15.000
Nesta aula você vai baixar o pacote
e instalar no Claude Code.

00:00:15.000 --> 00:00:28.000
Abra Downloads. Em Arquivo principal
está a sua cópia personalizada.

00:00:28.000 --> 00:00:40.000
Você pode baixar até cinco cópias por dia.

00:00:40.000 --> 00:01:00.000
Clique em Baixar. Depois, extraia o ZIP
em uma pasta de sua escolha.

00:01:00.000 --> 00:01:25.000
Abra Instalação e escolha a aba Claude Code.
O primeiro passo pede Node.js 20 ou superior.

00:01:25.000 --> 00:01:45.000
No terminal, rode node --version.
Se precisar, rode gh auth login.

00:01:45.000 --> 00:02:15.000
Na pasta com instalar.mjs, rode
node instalar.mjs claude. Digite ACEITO
quando o instalador pedir.

00:02:15.000 --> 00:02:40.000
No Claude Code, rode /model e depois /agents.
Confira os agentes knust.

00:02:40.000 --> 00:03:00.000
Se algo falhar, use Desfazer na página
de Instalação, o Assistente ou o Suporte.
```

---

## Vídeo 02: instalar com Codex

Duração alvo: 3 min (faixa 2 a 4). Mesmo formato. Tutorial associado: `/conta/tutoriais/instalar-com-codex`.
Pré-requisito do espectador: Codex já instalado e com login feito (o TUTORIAL exige; não ensina a instalar). O vídeo diz isso explicitamente.

### Storyboard e cenas

| Cena | Tempo | Tela | Gravação | Comando ou ação |
|---|---|---|---|---|
| 1 | 0:00-0:15 | `/conta/instalacao`, aba Codex | Portal | Mostrar as duas abas e escolher Codex |
| 2 | 0:15-0:40 | Passos "Pré-requisitos" e "Instalar e acessar o Codex" | Portal | Copiar `node --version`, `gh auth login` |
| 3 | 0:40-1:00 | Terminal | **[GRAVAÇÃO REAL DO DONO]** | `node --version`; `gh auth login` se necessário |
| 4 | 1:00-1:25 | Passo "Configuração" com o aviso de modelos | Portal | Ler o aviso: nomes de modelo dependem da conta |
| 5 | 1:25-2:00 | Terminal na pasta extraída | **[GRAVAÇÃO REAL DO DONO]** | `node instalar.mjs codex`; digitar ACEITO |
| 6 | 2:00-2:30 | Codex, Settings > Hooks | **[GRAVAÇÃO REAL DO DONO]** | Aprovar os hooks e reiniciar o Codex |
| 7 | 2:30-2:50 | Terminal Git Bash | **[GRAVAÇÃO REAL DO DONO]** | `ls ~/.codex/agents/knust-* ~/.agents/skills \| grep knust` |
| 8 | 2:50-3:10 | `/conta/instalacao`, "Primeira utilização" | Portal | Mostrar `prepare este repositório para o Setup Knust`; encerramento |

A cena 4 ainda mostra o texto real do aviso. Se o dono tiver modelos diferentes, o vídeo deve mostrar a troca de `codex_model` e `model` apenas se for gravada de verdade.

### Narração (pt-BR)

1. "Nesta aula você instala o Knust AI Setup no Codex. Você precisa do Codex instalado e com login feito."
2. "Na página de Instalação, abra a aba Codex. Confirme o Node.js 20 ou superior e o login do GitHub CLI."
3. "No terminal, rode node --version. Se precisar, rode gh auth login."
4. "Atenção ao aviso de configuração: os nomes de modelo do Codex dependem da sua conta. Se algum não existir, o tutorial explica quais arquivos ajustar antes de rodar o instalador de novo."
5. "Feche o Claude Code e o Codex. Na pasta extraída, rode node instalar.mjs codex. Leia a licença e digite ACEITO."
6. "Abra o Codex, vá em Settings, Hooks, e aprove os hooks. Depois reinicie o Codex."
7. "Para conferir, rode no Git Bash o comando de verificação que está na página. Os agentes knust devem aparecer na lista."
8. "Em cada repositório, peça ao agente: prepare este repositório para o Setup Knust. Não precisa citar skill nem agente. Até a próxima."

### Legendas (WebVTT, tempos estimados)

```vtt
WEBVTT

00:00:00.000 --> 00:00:15.000
Nesta aula você instala o Knust AI Setup
no Codex. É preciso ter o Codex com login.

00:00:15.000 --> 00:00:40.000
Na página Instalação, abra a aba Codex.
Confirme Node.js 20+ e o login do GitHub CLI.

00:00:40.000 --> 00:01:00.000
No terminal, rode node --version.
Se precisar, rode gh auth login.

00:01:00.000 --> 00:01:25.000
Os nomes de modelo do Codex dependem
da sua conta. Veja o aviso na página.

00:01:25.000 --> 00:02:00.000
Na pasta extraída, rode
node instalar.mjs codex e digite ACEITO.

00:02:00.000 --> 00:02:30.000
No Codex, aprove os hooks em
Settings, Hooks, e reinicie.

00:02:30.000 --> 00:02:50.000
Confira os agentes knust com o comando
de verificação da página.

00:02:50.000 --> 00:03:10.000
Em cada repositório, peça: prepare este
repositório para o Setup Knust.
```

---

## Orientações de edição

- Cortes secos; sem música alta (opcional: trilha instrumental baixa, com licença registrada).
- Zoom de 125% a 150% em terminal e botões; cursor visível; clique destacado.
- Legenda incorporada **não**; entregue `.vtt` separado (acessibilidade e troca de idioma).
- Cenas de terminal: se o instalador demorar, acelere até 4x com indicação "acelerado" na tela. Nunca corte a saída de modo que mude o sentido.
- Borre ou recorte e-mail, ID de cópia, caminho com nome de usuário, tokens e qualquer saída de `gh auth login`.
- Exporte H.264 MP4 (AAC, 128 kbps). Mire em menos de 80 MB por vídeo. Gere também um poster `.jpg`.

## Onde publicar

- Arquivos: `apps/web/public/tutorials/video-01.mp4`, `video-01.pt-BR.vtt`, `video-01.jpg` (e `video-02.*`).
- **Mesma origem por causa da CSP** (`default-src 'self'`, sem frames de terceiros). Não use YouTube nem Vimeo embutido.
- Depois de gravados, preencha o campo `video` do tutorial correspondente em `content/tutorials.ts` (`VideoPlayer` já existe em `components/VideoPlayer.tsx`, com velocidades, salto de 5 s e progresso em `localStorage`). O teste de `Tutorials.test.tsx` hoje exige zero vídeos; atualize-o junto.
- Peso no repositório: MP4 grande no Git infla o histórico. Alternativa a decidir com o dono: Git LFS ou armazenamento privado servido por rota autenticada (o proposto em [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md), `/admin/videos`).
- Os vídeos ficam em pasta pública do site: qualquer pessoa com a URL assiste. Aceitável só porque o conteúdo é o passo a passo de instalação, sem material licenciado. Se o dono quiser restringir a clientes, precisa de rota autenticada.

## Checklist

- [ ] Dono decidiu o nome oficial do produto.
- [ ] Conta de teste com acesso ativo; dados pessoais ocultos.
- [ ] Vídeo 01 gravado: cenas 3, 5, 6, 7 com execução real.
- [ ] Vídeo 02 gravado: cenas 3, 5, 6, 7 com execução real.
- [ ] Narração conferida contra o TUTORIAL (versão atual).
- [ ] Legendas `.vtt` reajustadas sobre o corte final e revisadas.
- [ ] Duração entre 2 e 4 min cada.
- [ ] MP4 + `.vtt` + poster em `apps/web/public/tutorials/`.
- [ ] `video` preenchido em `content/tutorials.ts`; rótulo "em produção" removido; teste ajustado.
- [ ] Reprodução testada no portal (teclado, velocidade, legenda, mobile).
- [ ] Licença da trilha sonora registrada (se houver).
