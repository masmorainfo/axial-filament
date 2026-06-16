# Como o Novo Sistema de Overlays Funciona (OBS + WebSocket)

Olá, Mestre M! Como prometido, aqui está a explicação detalhada de como a nossa nova arquitetura vai funcionar na prática. Pense nisso como o "manual do diretor" da sua live.

---

## 1. O Problema Anterior (WebM Pesado)
Antes, o plano era que a IA gerasse vídeos pesados `.webm` com fundo transparente e a gente tocasse isso por cima da live. 
**O problema:** Renderizar vídeos "on the fly" exige muita CPU, causa lentidão e é muito difícil enviar esses vídeos pesados para a nuvem da Vercel em tempo real sem causar lag na transmissão.

## 2. A Nova Solução (Web Nativo + OBS)
Nós transformamos o seu computador em um estúdio profissional automatizado. Em vez de criar vídeos pesados, vamos usar a **Poderosa Engine do OBS Studio** combinada com **Browser Sources Dinâmicas**. 

O fluxo é dividido em 3 Atores Principais:

### Ator 1: O Orquestrador (Seu Navegador / Teleprompter)
Você vai abrir o Orquestrador (onde está o Teleprompter O.A.C.) no seu navegador.
- Enquanto você fala, a **Web Speech API** escuta sua voz.
- O algoritmo de **Levenshtein** sabe exatamente qual palavra do roteiro você está pronunciando naquele milissegundo.
- Quando sua voz atinge uma palavra que a IA marcou como "Impacto Emocional" (ex: "suspense"), o Orquestrador **não** renderiza um vídeo. Em vez disso, ele manda um "zap" invisível e instantâneo usando uma tecnologia chamada **WebSocket** direto para o OBS Studio.

### Ator 2: O OBS Studio (A Engine Visual)
O OBS Studio estará aberto no seu computador. Ele tem um plugin nativo (já embutido nas versões novas) chamado **OBS WebSocket** (que roda na porta 4455).
- O OBS recebe o sinal do Orquestrador: *"Mestre M acabou de falar a palavra de impacto. Ligue a Cena de Suspense AGORA!"*
- Instantaneamente, o OBS liga a visibilidade de uma fonte. 

**Como fazemos os efeitos (O Efeito Homem-Aranha):**
Aqui entra o grande truque dos profissionais. No OBS, você vai usar um plugin chamado **Source Clone**. 
Você clona a sua câmera normal, e nesse clone você aplica os filtros absurdos (filtro vermelho, tremor de tela, lente distorcida). Esse clone fica invisível.
Quando o Orquestrador manda o comando via WebSocket, o OBS apenas "acende" (deixa visível) esse clone por 3 segundos, e depois apaga. É instantâneo, não pesa nada e o efeito é cinematográfico.

### Ator 3: O TikTok Live Studio (A Transmissão)
O TikTok Live Studio é meio "chato" e bloqueia links locais. Como contornamos isso?
- O OBS junta a sua câmera com os efeitos e overlays.
- Em vez de fazer a live pelo OBS, você clica no botão **"Iniciar Câmera Virtual"** do OBS.
- No TikTok Live Studio, você adiciona a sua câmera e escolhe a "OBS Virtual Camera".
- Pronto! O TikTok recebe a imagem final e mastigada pelo OBS, com todos os efeitos disparados pela IA, sem nem perceber que existe uma automação por trás.

---

## Resumo do Fluxo em Tempo Real

1. 🗣️ **Você fala:** "O universo esconde um grande segredo..."
2. 🧠 **Orquestrador escuta** e percebe que você chegou no gatilho `[Tensão_Extrema]`.
3. ⚡ **WebSocket age:** Manda um comando em 0.01 segundos para o OBS.
4. 🎬 **OBS reage:** Acende o *Source Clone* (com filtro vermelho e zoom) na sua cara.
5. 📱 **TikTok transmite:** O público vê o efeito acontecer perfeitamente sincronizado com o que você acabou de falar.
6. ⏱️ **4 Segundos depois:** O WebSocket manda o comando pra desligar o efeito e você volta ao normal.

Você não precisou apertar nenhum botão, o sistema foi o seu Diretor de TV autônomo.

Bom descanso! Quando acordar, vamos colocar a mão na massa para criar essas fontes e clones no OBS!
