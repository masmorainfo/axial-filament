# Constituição do Projeto (gemini.md)

## 🎯 Estrela Guia
Um sistema inteligente de direção visual para vídeos verticais/lives que analisa roteiros, sugere inserção de overlays com base em gatilhos emocionais (suspense, humor, etc.) na linha do tempo, e permite ao usuário disparar e controlar esses assets em tempo real via WebSockets (OBS Studio / Browser Sources).

## 💾 Esquemas de Dados (Schemas)

### 1. Entrada de Análise de Roteiro (`ScriptAnalysisRequest`)
```json
{
  "script_text": "string",
  "expected_duration_seconds": "number"
}
```

### 2. Mapa Emocional da IA (`TimelineSuggestion`)
```json
{
  "timeline": [
    {
      "start_time_estimate": "number",
      "text_snippet": "string",
      "emotion_tag": "string (ex: suspense, humor, quebra_expectativa)",
      "retention_score": "number (0-100)",
      "dopamine_trigger": "number (0-100)",
      "drop_risk": "number (0-100)",
      "overlay_priority": "string (critical | high | medium | low | none)",
      "suggested_overlay_type": "cinematic_text | particle | fx | image_pop | liquid_glass | factual_asset | null",
      "density_weight": "number (1-10)"
    }
  ]
}
```

### 3. Configuração do Overlay Selecionado (`OverlayConfig`)
```json
{
  "id": "string",
  "type": "string",
  "content": "string (texto, url da imagem, etc.)",
  "styling": {
    "font_family": "string",
    "color_palette": ["string"],
    "motion_preset": "string (ex: fade_in_scale, glitch_in)",
    "intensity": "number (1-10)"
  },
  "timing": {
    "start_time": "number",
    "duration": "number"
  }
}
```

### 4. Payload de Gatilho WebSocket (`WebSocketTrigger`)
```json
{
  "project_id": "string",
  "overlays": ["OverlayConfig"],
  "action": "trigger_scene | update_browser_source | toggle_source",
  "obs_target_name": "string"
}
```

## 🧠 Regras Comportamentais
1. **A IA Sugere, o Humano Decide:** O sistema NUNCA deve gerar e renderizar um pacote de overlays final automaticamente. Ele deve apenas apresentar a linha do tempo de sugestões, esperando a curadoria do usuário.
2. **Controle de Densidade Visual:** A UI e o validador do backend devem barrar ou emitir avisos (warnings) caso múltiplos overlays sobreponham-se gerando poluição visual (soma de `density_weight` muito alta em um mesmo instante).
3. **Não-Competição:** Os elementos visuais nunca devem cobrir a área central principal onde o rosto do apresentador geralmente fica (a não ser que seja um FX de tela cheia explícito).
4. **Reusabilidade (Presets):** Toda configuração de overlay customizada pelo usuário deve ter um botão "Salvar como Preset" atrelado àquela tag emocional específica.
5. **Lógica de Autoridade (Factual Overlays):** Ao identificar citações de nomes reais, autores, livros ou fatos documentados, o sistema não deve sugerir imagens genéricas de IA (Ex: um homem lendo um livro). Em vez disso, deve usar o overlay `factual_asset` sugerindo a imagem real (Ex: `[ATÍVO_REAL: "livro_estranherismo.png"]`). Isso economiza processamento e eleva a autoridade da narrativa.

## 🏛️ Invariantes Arquiteturais (Camadas A.N.T.)
- **Camada 1 (Arquitetura):** POPs definirão estritamente como a LLM deve fatiar o texto e inferir emoções sem alucinar timestamps.
- **Camada 2 (Navegação):** O motor de aplicação (Front-end Web + Backend) orquestrará as chamadas da LLM, salvará presets no banco de dados e enviará as ordens de renderização.
- **Camada 3 (Ferramentas):** A renderização pesada foi abolida. A "Engine Visual" será o **OBS Studio**. O Orquestrador se conectará localmente via **OBS WebSocket** para disparar Browser Sources dinâmicas (React/CSS) e alternar visibilidade de Sources (ex: Source Clone) em tempo real. A imagem final é enviada via Câmera Virtual para a plataforma de streaming.

## 🛠️ Log de Manutenção
* **04/06/2026**: Implementado Teleprompter Inteligente O.A.C. com avanço guiado por voz (Web Speech API).
* **[CONCLUÍDO]**: O algoritmo de Distância de Levenshtein e normalização fonética já estão plenamente operacionais no Orquestrador (`web/src/app/orquestrador/page.tsx`), garantindo o avanço suave em palavras homófonas.
* **15/06/2026**: 
  - Criado script de análise de sincronia áudio/vídeo (`analyze_sync.py`) e resolvido o problema de dessincronização via conversão para Constant Frame Rate (CFR) com `ffmpeg`.
  - Mensurado o atraso (latência) de ~1367ms entre áudio e vídeo na captura, com mitigação via filtro "Atraso de renderização".
  - Validados os testes práticos (end-to-end) da "Saída Interna" (WebSockets -> `/live`), garantindo o funcionamento perfeito das animações dos overlays no navegador (e prontos para o TikTok Live Studio/OBS).
* **18/06/2026**:
  - Concluída a renderização visual do guia fonético (Furigana) no Orquestrador (`web/src/app/orquestrador/page.tsx`) utilizando a tag nativa `<ruby>` e `<rt>`.
  - Corrigido o CSS do `<rt>` removendo posição absoluta e inserido o espaçamento `leading-loose` no texto base do teleprompter para impedir sobreposição entre as linhas.
  - Implementado o botão "Carregar Teste" (`web/src/app/page.tsx`) com um roteiro rico em palavras estrangeiras (ex: Haruki Murakami, Quentin Tarantino, Friedrich Nietzsche) para validação do modelo fonético da IA.
* **20/06/2026**:
  - Refinamento do tratamento de erros no fluxo de "Ativos Factuais" (`web/src/app/page.tsx` e `web/src/app/api/image/route.ts`). Quando as APIs de imagem (Wikipedia/Unsplash) falham ao buscar nomes super específicos (ex: Brooke Erin Duffy), o sistema agora evita gerar alertas agressivos e, em vez disso, guia amigavelmente o usuário informando a indisponibilidade automática e alterando o estado da interface para a aba "Manual", respeitando a regra primária de que "A IA Sugere, o Humano Decide".
