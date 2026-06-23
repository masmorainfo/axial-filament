# Configuração da Câmera Pro Xtreme 4K como Webcam no OBS Studio

Este documento serve como guia rápido de referência para utilizar câmeras de ação 4K de baixo custo (como a Pro Xtreme 4K / XtremePro) como dispositivo de captura de vídeo (Webcam) diretamente no computador para uso em lives pelo OBS Studio, sem a necessidade de placa de captura ou celular.

## Passo a Passo de Conexão

1. **Ligue a câmera** e certifique-se de que ela tem alguma carga (ou tire a bateria se ela suportar funcionar direto na energia para evitar superaquecimento).
2. **Conecte a câmera ao computador** usando um cabo micro-USB ou USB-C (dependendo do modelo da sua câmera). É obrigatório que seja um **cabo de dados**, e não apenas um cabo de carregamento.
3. Assim que conectada, a tela da câmera acenderá e apresentará um menu com opções (que podem variar levemente de modelo para modelo):
   - *Mass Storage* (Armazenamento / Pendrive)
   - *PC Camera* (Webcam)
   - *Charging* (Carregamento)
4. Use os botões laterais (ou frontais) da câmera para selecionar **"PC Camera"** e confirme com o botão superior (Shutter/OK). A tela da câmera pode ficar preta com um ícone de PC ou mostrar a imagem da lente.
5. **Abra o OBS Studio**.
6. No painel de **"Fontes"** (Sources), clique no botão **"+"** e escolha **"Dispositivo de Captura de Vídeo"** (Video Capture Device).
7. Nomeie a fonte (ex: "Câmera de Ação") e dê OK.
8. Na janela de propriedades que abrir, no campo **Dispositivo**, procure e selecione a câmera. Geralmente ela aparece com nomes genéricos como "USB Camera", "PC Camera", "UVC Camera" ou "General UVC".
9. A imagem da sua câmera deve aparecer no preview. Você pode ajustar a resolução nessa mesma tela mudando de Padrão do Dispositivo para "Personalizado" e testando as resoluções (1920x1080 ou 1280x720).

---

## ⚠️ Limitações Importantes (Fique de olho!)

* **Resolução Reduzida no Modo USB:** Embora a câmera grave em 4K no cartão de memória interno, o modo Webcam/PC Camera transmite o vídeo comprimido pelo cabo USB, limitando a saída geralmente a **1080p (30fps)** ou **720p (30fps)**. Para lives, essa resolução é mais do que suficiente.
* **Risco de Superaquecimento:** Essas câmeras esquentam consideravelmente quando usadas de forma contínua. Em lives muito longas (mais de 1 ou 2 horas), ela pode travar ou desligar como medida de proteção térmica. 
   * *Dica de ouro:* Se a câmera permitir ligar sem a bateria no compartimento, faça isso. Utilizar apenas a energia do cabo USB reduz drasticamente o calor gerado internamente.
* **Sem Necessidade de Placa de Captura:** O grande trunfo é não precisar gastar com placas "HDMI Video Capture" usando a porta USB. Porém, se o objetivo for qualidade *máxima* com zero delay, o ideal futuro seria usar a saída Micro-HDMI (se houver e for limpa - Clean HDMI) espetada em uma placa de captura. Mas para começar, o USB é a solução ideal e de custo zero.
* **Qualidade de Áudio:** O microfone embutido dessas câmeras (especialmente se usadas com qualquer tipo de case) é de baixa qualidade. É altamente recomendável continuar utilizando um microfone condensador/dinâmico separado no OBS para capturar a sua voz.
