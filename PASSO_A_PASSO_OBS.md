# Guia de Configuração: Orquestrador VLAEG + OBS Studio

Este guia ensina como configurar o OBS Studio para receber os comandos automáticos do seu Orquestrador (via WebSocket).

## Requisitos
- OBS Studio v28 ou superior (pois já vem com o plugin WebSocket nativo).
- Plugin **Source Clone** instalado no OBS (para o "Efeito Homem-Aranha"). Link: [Source Clone no Fórum do OBS](https://obsproject.com/forum/resources/source-clone.1632/)

---

## Passo 1: Ligar o OBS WebSocket
O Orquestrador precisa de permissão para falar com o seu OBS.
1. Abra o OBS Studio.
2. Vá no menu superior: **Ferramentas** -> **Configurações do servidor WebSocket**.
3. Marque a caixa **Ativar servidor WebSocket**.
4. Deixe a Porta do servidor como **4455**.
5. Em "Informações do Servidor", **desmarque** a opção "Habilitar Autenticação" (para facilitar o uso na sua rede local). Se preferir manter ativado, certifique-se de configurar a senha idêntica na interface do Orquestrador.
6. Clique em Aplicar e OK.

---

## Passo 2: Criar a Cena Principal
O Orquestrador está programado para procurar uma cena chamada `CenaPrincipal` por padrão (você pode mudar isso no código depois, se preferir).
1. No OBS, crie uma Cena chamada exatamente: `CenaPrincipal` (respeitando maiúsculas).
2. Adicione a sua Câmera normal (Dispositivo de Captura de Vídeo) e o seu Microfone.

---

## Passo 3: Configurar os Efeitos de Texto/Glitch (A Browser Source Dinâmica)
O Orquestrador manda textos dinâmicos (como o alerta de TENSÃO EXTREMA) injetando o roteiro direto em uma página Web transparente.
1. Na sua `CenaPrincipal`, clique no botão `+` nas Fontes e adicione um **Navegador (Browser Source)**.
2. Nomeie essa fonte EXATAMENTE como: `VLAEG_Overlay` (respeite as maiúsculas e o underscore).
3. Na janela de propriedades que abrir:
   - **URL:** Coloque `http://localhost:3000/live`
   - **Largura:** 1080
   - **Altura:** 1920
   - Marque a caixa **"Atualizar o navegador quando a cena se tornar ativa"**.
   - Apague todo o texto na caixa **CSS Personalizado** (deixe em branco).
4. Clique em OK. 
> *Nota: Essa fonte deve ficar acima de todas as outras na lista.*

---

## Passo 4: Configurar o "Efeito Homem-Aranha" (Source Clone)
Para efeitos absurdos onde sua câmera treme, muda de cor ou ganha filtros pesados:
1. Na sua `CenaPrincipal`, clique no botão `+` e escolha **Source Clone**.
2. Nomeie a fonte exatamente com o nome da tag emocional do seu roteiro. Por exemplo, se a IA sugere o gatilho `surto`, nomeie a fonte como: `surto` (em minúsculo, igual à tag da IA).
3. Nas propriedades do clone, em **Clone**, selecione a sua Câmera Original.
4. Agora clique com o botão direito nesse clone (`surto`) -> **Filtros**.
5. Adicione filtros insanos! Exemplo: Correção de cor (vermelho sangue), Rolar/Scroll (para tremor), etc.
6. **MUITO IMPORTANTE:** Depois de configurar o clone para ficar perfeito, **clique no ícone de Olhinho (Visibilidade) dele para DESLIGAR**. Ele deve ficar invisível.

---

## Como a Mágica Acontece:
Você não precisará mexer mais em nada.
Quando você rodar o Orquestrador (`npm run dev`) e o seu teleprompter atingir a palavra do roteiro que tem a tag `surto`:
1. O Orquestrador mandará um sinal silencioso pro OBS.
2. O OBS vai "clicar" no olhinho do clone `surto` por você, deixando a câmera vermelha.
3. Após 4 segundos, o OBS vai clicar no olhinho de novo, desligando.

Se a tag for de texto cinematográfico, o Orquestrador vai mudar o link da Browser Source `VLAEG_Overlay` inserindo a frase impactante, e ela vai aparecer piscando na tela e depois sumir.

Tudo pronto. Boas lives!
