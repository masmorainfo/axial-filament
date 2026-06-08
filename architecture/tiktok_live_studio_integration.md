# Integração TikTok Live Studio e Soluções de Hardware/Software

*Este documento armazena o histórico e as decisões técnicas de arquitetura discutidas.*

## 1. O Problema do Contato Visual (Eye Contact) em Lives Longas
- **Constatação:** O uso de IA (ex: NVIDIA Broadcast Eye Contact) para manter o olhar preso à câmera gera um "uncanny valley" (vale da estranheza) e movimentos antinaturais em lives de longa duração, cansando o público.
- **Decisão Arquitetural (Hardware DIY):** Para a experiência premium do Axial Filament, foi definida a preferência pela construção de um Teleprompter Físico (vidro divisor de feixes / beam splitter) conectado a um monitor secundário ou smartphone via SpaceDesk/Duet. 
- **Benefício:** Permite a leitura do roteiro no Orquestrador e interação com o chat com o olhar direcionado à lente da câmera com microexpressões sacádicas reais, captando 100% da emoção do criador.

## 2. Restrição do TikTok Live Studio e a Solução Vercel
- **A Restrição:** O TikTok Live Studio proíbe o uso de links `localhost` ou IPs locais em sua "Fonte de Link" (Browser Source) por motivos de segurança.
- **A Solução:** O Orquestrador (Web) é hospedado na Vercel (ex: `https://axial-filament.vercel.app/live`), garantindo uma URL HTTPS confiável que o Live Studio aceita sem restrições.

## 3. O Dilema dos Arquivos Pesados (.webm)
Como o projeto gera overlays com fundo transparente de alta qualidade (muitas vezes localmente via notebook), precisamos definir a forma de entrega à Vercel:
- **Opção A (Storage Nuvem):** O notebook renderiza os vídeos pesados localmente e faz upload para um S3/Supabase. O overlay da Vercel toca via streaming da nuvem.
- **Opção B (Web Nativo):** Substituir vídeos em grande parte por animações CSS/React processadas ao vivo direto no navegador do Live Studio, abolindo a necessidade de uploads pesados.

## 4. Integração com o Tikfinity (Pendente de Decisão)
- O Tikfinity é considerado um excelente intermediário para burlar as limitações da API oficial do TikTok Live.
- **Possíveis Casos de Uso:**
  1. Usar o Tikfinity para ler os eventos da live (presentes, curtidas, chat) e disparar webhooks para o nosso backend na Vercel, permitindo que a IA do Orquestrador reaja ao vivo.
  2. Colocar o overlay do Axial Filament (Vercel) sob as camadas de alertas que o Tikfinity já gerencia de forma excelente.
- **Status:** O criador está estudando a viabilidade técnica do Tikfinity para bater o martelo sobre a melhor forma de interligar os sistemas.
