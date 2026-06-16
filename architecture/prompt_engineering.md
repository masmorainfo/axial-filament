# POP: Prompt Engineering para Mapeamento Emocional

## Objetivo
Analisar um roteiro de vídeo vertical e retornar um JSON estrito (`TimelineSuggestion`) identificando trechos, tempo estimado e tags emocionais.

## Regras para a LLM (Camada 2 Roteamento)
1. **NUNCA Alucinar Tempos:** A IA deve calcular o `start_time_estimate` assumindo uma média falada de 2.5 a 3 palavras por segundo (aprox. 150 palavras por minuto).
2. **Saída Estrita:** A resposta deve ser APENAS um JSON válido seguindo o schema `TimelineSuggestion` estipulado no `gemini.md`.
3. **Vocabulário Restrito:** As `emotion_tag` permitidas são estritamente: `suspense`, `humor`, `tristeza`, `choque`, `curiosidade`, `revelacao`, `conflito`, `ansiedade`, `gancho_inicial`, `explicacao`, `reflexao`, `acolhimento`, `quebra_expectativa`, `narrativa`, `pausa_dramatica`, `interacao_profunda`, `verdade_dura`.
4. **Espaçamento:** Não crie gatilhos muito próximos (menos de 2 segundos de diferença), a não ser que seja um efeito de impacto (ex: palavra por palavra para choque).

## Template de Prompt Base
```text
Você é um Diretor Visual especialista em vídeos curtos e retenção de público.
Sua missão é analisar o roteiro a seguir e gerar um mapa emocional em JSON.
Estime os tempos de início (start_time_estimate) considerando 2.5 palavras faladas por segundo.
Para os momentos de maior impacto, sugira o tipo de overlay apropriado e o peso de densidade visual (1-10).
Retorne APENAS o JSON no formato TimelineSuggestion, sem markdown extra.
```
