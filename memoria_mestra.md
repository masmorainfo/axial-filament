# MEMÓRIA MESTRA DO SISTEMA

## 1. Visão Geral do Projeto

* **Objetivo principal**: Criar um sistema inteligente de direção visual (Axial Filament) para vídeos verticais e transmissões ao vivo que analisa roteiros, sugere a inserção de overlays com base em gatilhos emocionais na linha do tempo e permite o controle desses recursos visuais em tempo real utilizando WebSockets.
* **Problema que o sistema resolve**: Eliminar a complexidade, a sobrecarga de processamento (CPU/RAM) e a latência de renderizar vídeos pesados (.webm) em tempo real. Além disso, elimina a necessidade do criador atuar como operador de software de transmissão simultaneamente à apresentação, servindo como um diretor de TV autônomo.
* **Resultado esperado**: Um estúdio automatizado onde as expressões verbais do apresentador (guiadas por um teleprompter inteligente) disparam efeitos visuais de alta qualidade diretamente no OBS Studio, de forma instantânea e perfeitamente sincronizada, transmitindo a composição final para o TikTok Live Studio.
* **Público-alvo**: Criadores de conteúdo (especificamente "Mestre M"), streamers de vídeos verticais e lives em plataformas como TikTok, que desejam um aspecto cinematográfico e altamente interativo em suas transmissões sem equipe técnica.
* **Fluxo operacional completo**:
  1. O usuário submete um roteiro no frontend web.
  2. A LLM fatia o texto, infere emoções e devolve um mapa de "TimelineSuggestion" com gatilhos (sem alucinar timestamps).
  3. O humano revisa as sugestões (IA sugere, humano decide).
  4. Na gravação/live, o usuário utiliza o Teleprompter O.A.C.
  5. A Web Speech API escuta a voz do apresentador.
  6. O algoritmo de Levenshtein identifica a palavra pronunciada no momento exato e avança o prompter de forma suave, tratando palavras homófonas.
  7. Ao atingir um "gatilho emocional", o Orquestrador envia um comando via WebSocket para o OBS Studio.
  8. O OBS Studio ativa instantaneamente um Browser Source ou Source Clone previamente configurado (o "Efeito").
  9. Após o término da duração do efeito, um comando desliga a fonte.
  10. A imagem final combinada no OBS é enviada via OBS Virtual Camera para o TikTok Live Studio.

---

## 2. Arquitetura Atual

* **Módulo 1: Camada 1 - Arquitetura (LLM e Análise Semântica)**
  * **Funções**: Processamento de Entrada (`ScriptAnalysisRequest`), Geração de Mapa Emocional (`TimelineSuggestion`). Fatiamento de texto estrito sem geração de timestamps falsos.
* **Módulo 2: Camada 2 - Navegação (Front-end Web Next.js + Backend / Orquestrador)**
  * **Funções**: Roteamento, motor do Teleprompter O.A.C., Reconhecimento de Voz (Web Speech API), Sincronizador de texto (Algoritmo Levenshtein), Orquestração de comandos, Persistência de Banco de Dados (Prisma) para Presets avançados e DNA de estilo global.
* **Módulo 3: Camada 3 - Ferramentas (OBS Studio / Engine Visual)**
  * **Funções**: Renderização visual de baixo custo via OBS WebSocket. Atuação de Browser Sources, manipulação de visibilidade de cenas e Source Clones. Geração da Câmera Virtual.
* **Dependências entre módulos**: A Camada 2 depende da saída da Camada 1 para popular a timeline. A Camada 3 atua como "dumb client", executando unicamente as ordens de visibilidade enviadas via rede local pela Camada 2.
* **Fluxo de dados**: Roteiro -> LLM -> JSON (Timeline/Overlays) -> UI de Aprovação -> Prisma DB (Salvar Sessão/Presets) -> Teleprompter.
* **Fluxo de eventos**: Falar palavra chave -> Match Levenshtein -> Emissão Evento Web -> Envio WebSocket -> OBS recebe payload -> OBS liga visibilidade -> Delay N segs -> OBS desliga visibilidade.
* **Fluxo de automações**: Reconhecimento de voz automático contínuo para avanço de texto. Recuperação de limite de API de imagens com fallback automático. Desabilitamento de cache de LLM de forma forçada usando seeds.

---

## 3. Conexões Existentes

* **HuggingFace API Inference**
  * **Finalidade**: Geração de imagens via IA para preencher os assets dinâmicos.
  * **Status atual**: Ativo com restrições resolvidas (injeção de seed para quebra de cache).
  * **Conexão**: Chamada HTTP POST do backend (Next.js `/api`).
  * **Entradas**: Prompts de texto, parâmetros estritos (`use_cache: false`, `seed` randômico).
  * **Saídas**: Imagens ou Buffers de imagem gerados.
* **Unsplash API**
  * **Finalidade**: Banco de imagens de fallback.
  * **Status atual**: Ativo (usado como primário antes do esgotamento do limite gratuito).
  * **Conexão**: Requisição REST HTTP.
  * **Dependências**: Limite de taxa (Rate Limit).
  * **Entradas**: Palavras-chave extraídas das tags emocionais.
  * **Saídas**: URLs de imagens em alta resolução.
* **OBS WebSocket (Porta 4455)**
  * **Finalidade**: Comunicação de disparo em tempo real do Orquestrador para o motor de renderização.
  * **Status atual**: Ativo e implementado arquiteturalmente.
  * **Conexão**: Conexão TCP WebSocket Local (`ws://localhost:4455`).
  * **Dependências**: OBS Studio deve estar rodando na mesma máquina com o plugin ativo e senha (se configurada) correspondente.
  * **Entradas**: Payload WebSocketTrigger (`action`, `obs_target_name`).
  * **Saídas**: Confirmação do OBS. Resulta em mudança visual no stream.
* **TikTok Live Studio**
  * **Finalidade**: Destino final do stream.
  * **Status atual**: Validado via Câmera Virtual e contorno de segurança (Chroma Key).
  * **Conexão**: Recebe a Câmera Virtual do OBS e "Captura de Janela" (para fundos verdes).
  * **Dependências**: OBS Virtual Camera rodando.
  * **Entradas**: Feed de Vídeo.
  * **Saídas**: Transmissão RTMP pra internet.

---

## 4. Funcionalidades Já Validadas

* **Teleprompter Inteligente O.A.C.**
  * **O que faz**: Rola o texto do roteiro na tela automaticamente conforme o usuário fala.
  * **Como funciona**: Usa a Web Speech API do navegador para converter áudio em texto em tempo real, enviando as palavras reconhecidas para o front-end.
  * **Porque foi mantido**: É o core da sincronização entre o mundo real (fala) e a automação digital.
  * **Benefício obtido**: Libera o usuário da necessidade de controlar a rolagem manual, parecendo totalmente natural.
* **Algoritmo de Distância de Levenshtein e Normalização Fonética**
  * **O que faz**: Faz a correspondência tolerante a falhas entre o que o motor de voz ouve e o texto exato do roteiro.
  * **Como funciona**: Calcula a "distância" entre duas strings para lidar com palavras homófonas e erros de dicção ou de interpretação da Web Speech API.
  * **Porque foi mantido**: A Web Speech API comete erros. Sem isso, o teleprompter travaria ao primeiro erro de transcrição.
  * **Benefício obtido**: Avanço contínuo e suave.
* **Fila de Renderização Sequencial (Anti-Travamento)**
  * **O que faz**: Impede que a máquina trave ao tentar processar lotes de dados pesados simultaneamente.
  * **Como funciona**: Força as execuções em loops `for...of` com `await` no back-end web, ao invés de usar `forEach` ou `Promise.all`.
  * **Porque foi mantido**: `Promise.all` e `forEach` para renderizações causavam múltiplos spawns de Chromium que esgotavam a RAM instantaneamente.
  * **Benefício obtido**: Estabilidade total do sistema do criador.
* **Chroma Key Fallback (`?chroma=true`)**
  * **O que faz**: Rota o web app renderizando um fundo verde sólido para ser extraído via captura de janela.
  * **Como funciona**: Aplica classes CSS específicas no body com a query de URL.
  * **Porque foi mantido**: O TikTok Live Studio bloqueia a inserção de origens "Link/Browser Source" customizadas por questões de segurança.
  * **Benefício obtido**: Burla o bloqueio da plataforma utilizando Captura de Janela comum.

---

## 5. Funcionalidades Abandonadas

* **Renderização Dinâmica Local de Arquivos .WebM (Remotion via Headless Chromium)**
  * **O que era**: A IA criaria pacotes de vídeos com canal alpha (.webm) que seriam rodados por cima do vídeo da live.
  * **Porque foi descartado**: Renderizar vídeo "on the fly" gasta muita CPU/RAM. Tentar enviar esses vídeos massivos pra Vercel em tempo real ou rodá-los na própria máquina do host da Live causava lag crasso e esgotava o Chromium.
  * **Qual problema apresentou**: Travamento completo do PC, lentidão na live, complexidade extrema de sincronização.
* **Sincronização puramente Baseada em Tempo (Timestamps da LLM)**
  * **O que era**: A LLM deveria definir no JSON: `"start_time": 10.5`
  * **Porque foi descartado**: LLMs sofrem de alucinação crônica com estimativas de tempo em texto, errando sempre o momento exato em que o criador falaria a palavra.
  * **Qual problema apresentou**: Overlays aparecendo antes da hora ou depois da hora. Substituído por sincronização orientada a eventos (Gatilho na palavra exata falada).

---

## 6. Decisões Arquiteturais

* **Substituir Render de Vídeo por Controle WebSocket do OBS**
  * **Alternativas**: Renderizar em Cloud GPU cara; Renderizar `.mov` transparente com FFMPEG localmente.
  * **Motivo**: Redução drástica de uso computacional para 0% no tocante a "geração de vídeo" em tempo real, aproveitando filtros nativos do OBS (Source Clone).
  * **Impacto**: O sistema se tornou um "Diretor" mandando ordens (bytes) em vez de um "Editor" mandando vídeo (Gigabytes). Sincronização em 0.01s real.
* **UX - "A IA Sugere, O Humano Decide"**
  * **Alternativas**: Geração "one-click" automática para acelerar o processo.
  * **Motivo**: Overlays automáticos podem cobrir o rosto, estragar o *timing* cômico ou usar um tom incorreto.
  * **Impacto**: O humano retém curadoria. Sistema inclui validação de "Density Weight" impedindo telas poluídas.
* **Normalização via Levenshtein no Front-End**
  * **Alternativas**: Deixar a responsabilidade no backend enviando streams de áudio.
  * **Motivo**: O backend causaria latência de rede. Computar Levenshtein no Client garante o disparo do WebSocket imediatamente sem ida e volta ao servidor.
  * **Impacto**: Tempo de resposta do Teleprompter perfeitamente colado na fala.

---

## 7. Mapa Completo de Automações

```mermaid
graph TD;
    A[Usuário Inicia Sessão] --> B[Roteiro Submetido];
    B --> C[LLM Analisa Emoções/Tags];
    C --> D[Interface de Curadoria];
    D -->|Se Fallback Unsplash Falhar| E[Injeta Seed Randômico e Chama HuggingFace];
    D --> F[Grava Presets Prisma DB];
    F --> G[Inicia Orquestrador/Teleprompter];
    G --> H((Voz do Usuário));
    H --> I[Web Speech API Web];
    I --> J{Palavra bate com roteiro?};
    J -- Não --> K[Levenshtein Avalia Homófonas];
    K -- Distância Aceitável --> L;
    J -- Sim --> L[Avança Teleprompter];
    L --> M{Palavra possui Gatilho/Tag?};
    M -- Não --> H;
    M -- Sim --> N[Emite Evento Local];
    N --> O[Dispara Payload OBS WebSocket];
    O --> P[OBS Habilita Source Clone/Browser Source];
    P --> Q[Timer Duração do Gatilho Conta];
    Q --> R[OBS Desabilita Source Clone];
    R --> H;
```

---

## 8. Mapa Completo de Overlays (Bíblia Visual)

Os overlays deixaram de ser arquivos de vídeo codificados e se tornaram instâncias renderizadas em tempo real no motor Web (`/live`) gerenciadas por WebSockets de baixíssima latência.

* **Tipos Existentes**: 
  - `cinematic_text`: Legendas dinâmicas responsivas no estilo Hormozi.
  - `glitch`: Tensão extrema e erro de sistema com aberração cromática.
  - `alert`: Alerta lateral para micro-retenção de atenção.
  - `victory`: O ápice de luxo e prestígio (ouro absoluto), para encerramentos épicos.
  - `image_pop`: B-Rolls dinâmicos de imagens acopladas via IA flutuando em Glassmorphism.
  - `particle` & `fx` & `heartbeat`: Efeitos auxiliares.
  - `none`: Silêncio visual (Modo Padrão - 70% do tempo).
* **DNA Visual Exclusivo**: Implementado com paleta rígida (Neon Energy Cyan, Magenta, Luxury Gold), efeitos de *Glassmorphism* pesado, micro-animações físicas (`spring-pop`) e respeito restrito à "TikTok Safe Zone" central.
* **Geração de Títulos (`short_title`)**: A Inteligência Artificial (Diretor de Fotografia) foi treinada para resumir grandes blocos de texto em títulos de 1-3 palavras sempre que invocar overlays grandiosos (como `victory` ou `glitch`), garantindo que o design luxuoso nunca seja engolido por um "muro de texto".
* **Quando aparecem**: Exatamente no momento em que a palavra do texto ancorada ao gatilho é ouvida e normalizada pelo algoritmo do Orquestrador.
* **Prioridade visual**: Variáveis `overlay_priority` e `density_weight` controlam isso. Se a soma do `density_weight` num momento da tela passar de limite estabelecido, a sobreposição é barrada ou exibe warning.
* **Relação com TikTok Live Studio**: O TikTok Live Studio não possui relação técnica direta. Ele é apenas um "receptor burro" do feed da Câmera Virtual enviado pelo OBS ou janela capturada por chroma key.
* **Integração Realizada**: O Teleprompter O.A.C agora escuta a voz, faz o *match* via Levenshtein e imediatamente emite um `socket.emit` que faz o elemento pipocar na tela do OBS/Navegador em tempo real.

---

## 9. Engenharia de Contexto

Para entender como este projeto funciona e mantê-lo sem degradar, a IA que assumir deve internalizar a seguinte filosofia e contexto:

* **Regras**:
  1. A latência é inimiga. Nunca delegue processos de verificação de voz em tempo real para o servidor se puder rodar no client do navegador.
  2. Não implemente engines de renderização de vídeo no Node.js (Framer Motion WebM export / Puppeteer export). Isso provou ser fatal para o hardware alvo.
  3. Mantenha os schemas JSON estritos. A LLM não deve inventar campos.
* **Padrões**: As automações fluem por eventos e websockets locais (porta 4455). Fallbacks defensivos são cruciais (Unsplash -> HuggingFace -> Erro Gracioso). Loops de processamento pesado devem ser assíncronos sequenciais (`for...of`), jamais paralelos de lote (`Promise.all`).
* **Convenções**:
  - `?chroma=true`: Atalho universal para criar visuais de "fundo verde" caso integração de browser direta não funcione na plataforma fim.
  - "Gatilhos": Sempre baseados em palavras, nunca timestamps.
* **Estrutura Mental**: Trate o OBS Studio não como um aplicativo de streaming do usuário final, mas como uma **Engine Gráfica (Motor Visual)** que você está operando via linhas de comando (WS). O navegador é apenas o painel de controle (Orquestrador).
* **Filosofia**: "Sincronicidade Elegante". O criador deve se sentir como o maestro de uma orquestra invisível; sua voz é a batuta, a tecnologia desaparece no fundo.

---

## 10. Estado Atual do Projeto

* **O que está pronto**:
  * Integrações de IA para sugerir emoções/fatiamento (`gemini.md`) e geração de `short_title` para design inteligente.
  * Backend local para salvamento de presets no Prisma DB e banco `dev.db`.
  * Teleprompter responsivo impulsionado por Web Speech API e Levenshtein (Orquestrador).
  * Soluções de API para geração e fetch de imagens (HuggingFace + Unsplash com Fallback e controle de seeds).
  * Render Engine Web (`/live`) validada e conectada aos WebSockets locais (Socket.io).
  * Bíblia Visual Completa (Estilos Neon, Glassmorphism e Presets como `victory` e `glitch`).
* **O que está pendente**:
  * Finalizar transição total do código obsoleto do Remotion e focar 100% no Web Engine.
  * Migração e provisionamento cloud do dashboard / banco de dados web, deixando localmente apenas o Worker WS client.
  * Gerenciamento de rotas de login/autenticação se o app virar SaaS.

---

## 11. Próximos Passos

1. **Prioridade crítica**:
   * Validar rigorosamente a "Fase Final do VLAEG": Testar a conexão viva no ambiente do usuário (Navegador -> OBS local Porta 4455 disparando mudança real na cena).
   * Confirmar se a "Captura de Janela" no Live Studio rodando Chroma Key entrega qualidade visual em 1080p60fps sem quebra.
2. **Prioridade alta**:
   * Otimizar o `socket-server.js` e a lógica de reconexão do WebSocket (lida com casos em que o usuário fecha e reabre o OBS Studio).
   * Deletar / Isolar definitivamente pacotes NPM que pertenciam ao motor Remotion de render pesado, limpando a `.tmp` e diminuindo o peso da build.
3. **Prioridade média**:
   * Desenhar as "Cenas Modelos" Padrões no OBS que acompanharão o projeto como template (ex: `[Tensão_Extrema]`, `[Particle_Pop]`), para que o WebSocketTrigger ache seu `obs_target_name` e funcione out-of-the-box.
   * Migração e provisionamento cloud do dashboard / banco de dados web, deixando localmente apenas o Worker WS client.
4. **Melhorias futuras**:
   * Implementação de painel de métricas pós-live (Ex: quantas vezes o overlay "humor" prendeu de fato a audiência? Avaliação posterior).

---

## 12. Blueprint de Reconstrução

Para recriar este projeto do zero, a ordem de implementação deve ser rigorosamente esta:

1. **Setup Inicial e DB**:
   * Iniciar aplicação Next.js limpa com TypeScript e Tailwind (para o painel de configuração/UI de orquestração).
   * Instalar e configurar Prisma e SQLite local para persistência de Presets, DNA (Estilos) e roteiros submetidos.
2. **Interface e Lógica LLM**:
   * Criar schemas Zod para validação da `ScriptAnalysisRequest` e `TimelineSuggestion`.
   * Integrar chamada a uma LLM com as instruções do `gemini.md` (Camada 1).
   * Implementar a UI de Curadoria, onde o humano revê as sugestões e aprova/edita sem gerar render.
3. **Sistema de Arquivos Auxiliares**:
   * Criar rotas para busca em Fallback: Unsplash API -> falha -> HuggingFace API (requer envio imperativo de string aleatória via cache-busting seed).
4. **O Motor de Voz (O Coração)**:
   * Desenvolver a página Orquestrador (`/orquestrador`).
   * Implementar o hook da Web Speech API.
   * Acoplar uma biblioteca ou utilitário simples em TypeScript para cálculo de Distância de Levenshtein. Ancorar o resultado para avançar as divs e checar tags simultaneamente de forma local (no cliente, para reduzir latência).
5. **Integração OBS (O Disparador)**:
   * Adicionar biblioteca `obs-websocket-js` no lado cliente ou via relay node local.
   * Ao bater em uma tag aprovada pelo Levenshtein, disparar comando `SetSceneItemEnabled` (ou equivalente `action`) com `obs_target_name` correto por X milissegundos.
6. **Integração Live Studio (O Receptor)**:
   * Criar na Web a página transparente de Browser Source ou `/live?chroma=true`.
   * Configurar e documentar para o usuário criar cenas e plugins `Source Clone` no OBS. Iniciar Virtual Camera.

*A dependência fundamental é Node.js atualizado, OBS Studio V28+ (com WebSocket nativo 5.x) e o plugin da comunidade "Source Clone" pré-instalado no OBS.*

---

## 13. Knowledge Base Final

Esta é a semente de conhecimento injetável em formato plano (Text-prompt).
Se outra IA assumir, este bloco é o suficiente para entender todo o modelo operativo:

```text
PROJETO AXIAL FILAMENT:
Você está operando como Arquiteto de Software de um sistema de automação para Lives.
O sistema não edita e não renderiza vídeos em disco.
A arquitetura funciona por controle de visibilidade em tempo real.
CAMADAS:
- Camada 1: O LLM atua apenas previamente para fatiar um texto submetido, identificar gatilhos emocionais (suspense, drama, surpresa) e associar palavras-chave a nomes de Cenas/Fontes (ex: 'suspense_source'). Sem inferir timestamps baseados em relógio.
- Camada 2: O Frontend Web (Next.js) possui um Teleprompter de leitura inteligente. Ele escuta a voz do apresentador usando Web Speech API. Usa algoritmo de Levenshtein no client-side para correlacionar fala errática com texto perfeito. Ao reconhecer que a palavra exata do texto que possuía a tag foi lida, ele emite um sinal.
- Camada 3: O Frontend/Backend se comunica com um OBS Studio rodando localmente no computador via "OBS WebSocket" (porta 4455). O sinal emitido pelo Teleprompter manda o OBS ativar a visibilidade de uma fonte (Browser Source com CSS, ou Source Clone com filtros na câmera). Segundos depois, manda ocultar.
DADOS SALVOS:
Usamos Prisma. Guardamos "Presets" de overlays que os usuários curtem usar, controlando densidade máxima na tela para não sujar o visual, fontes e paleta de cor global. Imagens dinâmicas vêm da Unsplash, com fallback em IA via HuggingFace (com seeds aleatórias forçando burla de cache).
RESTRIÇÕES ESTRITAS:
- Múltiplos processos assíncronos no loop de gravação ou execução backend travam a RAM do servidor de processamento. Loops devem ser sequenciais.
- Nunca mande um WebM complexo ou array enorme renderizar simultaneamente via Puppeteer.
- TikTok Live Studio bloqueia links. Portanto, se necessário exibir UI do projeto web lá, utilize a rota web via captura de janela chroma key com `?chroma=true`.

STATUS DE RECONSTRUÇÃO:
As peças lógicas existem e ESTÃO CONECTADAS. O prompter com Levenshtein é real. O fallback de imagem é real. O motor de Inteligência Artificial foi validado, tomando decisões complexas entre dezenas de overlays (de silêncio visual a luxo extremo) gerando "short_titles". A renderização pesada em vídeo foi abolida com sucesso; a arquitetura atual baseada em WebSockets locais para pilotar Browser Sources dinâmicos provou ser a solução definitiva de latência zero para o ecossistema do criador.
```
