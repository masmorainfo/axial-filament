# POP: Regras de Densidade Visual (Controle de Poluição)

## Objetivo
Garantir que a inserção de overlays não concorra com o apresentador ou polua a tela, respeitando o "Controle de Densidade Visual".

## Cálculo do Peso (Density Weight)
Cada componente da biblioteca modular possui um peso intrínseco (1-10):
- **1-3:** Efeitos sutis, partículas finas, micro-textos no rodapé.
- **4-6:** Textos animados médios, imagens pop-up laterais, emojis.
- **7-9:** Palavras de impacto gigantes, efeitos de falha (glitch) intensos sobre a tela toda.
- **10:** Flashbangs, mudanças completas de cenário (tela cheia coberta).

## Invariante de Conflito (Camada 2 - Validador)
Para cada segundo `S` do vídeo, calcule a soma de `density_weight` de todos os overlays ativos (onde `S` está entre `start_time` e `start_time + duration`).

**Regra:** `Sum(density_weight_active) <= 12`

### Exceções e Ações
1. **Soma > 12:** O sistema emite um ALERTA de poluição visual na interface do usuário (ex: borda vermelha na timeline).
2. **Overlap de Textos:** Dois overlays do tipo `cinematic_text` nunca devem estar ativos no mesmo exato centro da tela simultaneamente, independente do peso. O sistema deve alertar se dois `type="text"` coincidirem na mesma posição.
