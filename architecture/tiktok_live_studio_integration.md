# Integração TikTok Live Studio e Soluções de Hardware/Software

*Este documento armazena o histórico e as decisões técnicas de arquitetura discutidas.*

## 1. O Problema do Contato Visual (Eye Contact) em Lives Longas
- **Constatação:** O uso de IA (ex: NVIDIA Broadcast Eye Contact) para manter o olhar preso à câmera gera um "uncanny valley" (vale da estranheza) e movimentos antinaturais em lives de longa duração, cansando o público.
- **Decisão Arquitetural (Hardware DIY):** Para a experiência premium do Axial Filament, foi definida a preferência pela construção de um Teleprompter Físico (vidro divisor de feixes / beam splitter) conectado a um monitor secundário ou smartphone via SpaceDesk/Duet. 
- **Benefício:** Permite a leitura do roteiro no Orquestrador e interação com o chat com o olhar direcionado à lente da câmera com microexpressões sacádicas reais, captando 100% da emoção do criador.

## 2. Restrição do TikTok Live Studio e a Solução Vercel
- **A Restrição:** O TikTok Live Studio proíbe o uso de links `localhost` ou IPs locais em sua "Fonte de Link" (Browser Source) por motivos de segurança.
- **A Solução:** O Orquestrador (Web) é hospedado na Vercel (ex: `https://axial-filament.vercel.app/live`), garantindo uma URL HTTPS confiável que o Live Studio aceita sem restrições.

## 3. A Solução para Renderização: OBS Studio + WebSockets
Abandonamos a ideia de exportar centenas de arquivos `.webm` pesados. Confirmamos a adoção de uma arquitetura Web Nativa e Event-Driven:
- **Render Engine Local (OBS Studio):** Usaremos o OBS Studio rodando localmente na máquina do criador para ser o maestro visual. O OBS usa *Browser Sources* (React/CSS hospedadas na Vercel ou localhost) que são dinâmicas.
- **Orquestrador via WebSocket:** O Orquestrador (Web App) não gera vídeos. Quando o teleprompter detecta a palavra-chave falada pelo criador, ele envia um comando instantâneo via **OBS WebSocket** (porta 4455 local).
- **TikTok Live Studio via Virtual Camera:** O OBS recebe o comando WebSocket, exibe o overlay React imediatamente, aplica filtros (ex: Source Clone) e envia a imagem final mixada para o TikTok Live Studio através da **Câmera Virtual do OBS**. Isso dribla as restrições do TikTok e garante zero lag.

## 4. Integração com o Tikfinity (Pendente de Decisão)
- O Tikfinity é considerado um excelente intermediário para burlar as limitações da API oficial do TikTok Live.
- **Possíveis Casos de Uso:**
  1. Usar o Tikfinity para ler os eventos da live (presentes, curtidas, chat) e disparar webhooks para o nosso backend na Vercel, permitindo que a IA do Orquestrador reaja ao vivo.
  2. Colocar o overlay do Axial Filament (Vercel) sob as camadas de alertas que o Tikfinity já gerencia de forma excelente.
- **Status:** O criador está estudando a viabilidade técnica do Tikfinity para bater o martelo sobre a melhor forma de interligar os sistemas.
