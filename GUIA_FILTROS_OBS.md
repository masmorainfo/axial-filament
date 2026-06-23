# 🎬 Guia de Filtros OBS (A Visão do Diretor)

Este guia contém as configurações de filtros para as fontes de cena (Source Clones) de emoção no OBS Studio.
O sistema ativará essas fontes por cerca de 4 segundos durante sua fala para causar um impacto subconsciente na audiência.

## 🛠️ Como Adicionar
Para cada fonte listada abaixo (ex: `tristeza`, `choque`):
1. No OBS, clique com o **botão direito** na fonte.
2. Selecione **Filtros (Filters)**.
3. Na seção debaixo, **Filtros de Efeito (Effect Filters)**, clique no ícone de `+`.
4. Adicione os filtros conforme as receitas abaixo.

---

## 🔴 As Emoções Pesadas

### `tristeza` (O Mundo Frio)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Zere a Saturação para `-0.80` (quase preto e branco). 
  - Abaixe levemente o Brilho. 
  - Altere a cor de "Multiplicação de Cor" para um tom azul-acinzentado. 
  - **Efeito Esperado:** A tela parecer sem vida.

### `verdade_dura` (Cru e Realista)
- **Filtro 1:** Nitidez (Sharpen) 
  - **Configuração:** Valor em `0.25`. Isso vai marcar seus poros e texturas, tirando o aspecto "embelezado" do vídeo.
- **Filtro 2:** Correção de Cor 
  - **Configuração:** Diminua um pouco a saturação.

### `choque` (O Alarme Visual)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Contraste no máximo (`0.80`).
  - Saturação alta.
  - Multiplicação de Cor puxada para um vermelho tijolo.
  - *(Dica Pro: Se usar o plugin gratuito 'Move Transition', adicione um Zoom In brusco).*

---

## 🟡 A Narrativa de Tensão

### `suspense` (O Clima Noir)
- **Filtro 1:** Correção de Cor
  - **Configuração:** Contraste lá em cima, Gama em `-0.30` (sombras bem escuras para esconder o fundo).
- **Filtro 2:** Cortar/Preencher (Crop)
  - **Configuração:** Corte 150px no Topo e 150px na Base. Isso cria barras pretas automáticas simulando tela de cinema widescreen.

### `conflito` (Desconforto Visual)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Mude a *Matiz (Hue)* levemente para criar uma coloração estranha (esverdeada ou avermelhada).
  - Aumente o Contraste.

### `pausa_dramatica`
- **Filtro:** Escalonar/Proporção (Scale/Aspect Ratio)
- **Configuração:** 
  - Diminua levemente sua imagem.
  - Adicione uma fonte de Fundo de Cor (Sólido Preto) atrás de você na cena.
  - **Efeito Esperado:** Você fica menor na tela em meio ao escuro enquanto faz o silêncio.

---

## 🟢 O Despertar e a Conexão

### `revelacao` (A Luz Divina)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Aumente o Brilho e o Gama. 
  - Multiplicação de Cor em tom Amarelo/Dourado pastel. 
  - **Efeito Esperado:** A imagem deve ficar quente e quase estourando de luz suave.

### `explicacao` & `interacao_profunda` (Intimismo)
- **Filtro:** Cortar/Preencher ou Escalonar
- **Configuração:** 
  - Faça apenas um leve Zoom In (ex: 10%) no seu rosto.
  - **Efeito Esperado:** Simula uma troca de câmera para uma lente mais fechada e intimista.

### `reflexao` (A Lembrança)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Adicione um tom Sépia (marrom claro) na Multiplicação de cor. 
  - Abaixe o contraste. 
  - **Efeito Esperado:** Imagem mais "lavada" (faded) e analógica, como uma lembrança.

### `gancho_inicial` (Pegação de Atenção)
- **Filtro:** Correção de Cor
- **Configuração:** 
  - Saturação em `0.50` (cores ultra vibrantes).
  - Contraste elevado. 
  - **Efeito Esperado:** Imagem chamativa para prender o olhar no primeiro segundo.

---
*Dica: As fontes como `narrativa` ou `curiosidade` podem ficar sem filtros ou com configurações bem sutis (como apenas um leve brilho extra).*
