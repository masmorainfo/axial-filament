import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

export async function POST(request: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    const { script_text } = await request.json();

    if (!script_text) {
      return NextResponse.json({ error: 'Roteiro vazio' }, { status: 400 });
    }

    const safeScriptText = script_text.length > 15000 
      ? script_text.slice(0, 15000) + "... [Texto Truncado por Segurança]" 
      : script_text;

    // ==========================================
    // AGENTE 1: DIRETOR NARRATIVO
    // ==========================================
    const narrativeSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        chunks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              start_time_estimate: { type: Type.INTEGER },
              text_snippet: { type: Type.STRING },
              emotion_tag: { type: Type.STRING },
              retention_score: { type: Type.INTEGER },
              dopamine_trigger: { type: Type.INTEGER },
              drop_risk: { type: Type.INTEGER }
            },
            required: ['start_time_estimate', 'text_snippet', 'emotion_tag', 'retention_score', 'dopamine_trigger', 'drop_risk']
          }
        }
      },
      required: ['chunks']
    };

    const narrativePrompt = `Você é o "Diretor Narrativo".
Sua missão é fatiar o roteiro em blocos lógicos baseados na progressão do discurso.
NÃO tome decisões visuais ou de edição. Foque apenas na psicologia da retenção.

Regras Críticas:
1. AGRUPE IDEIAS: Não fatie o roteiro a cada vírgula ou frase curta. Agrupe sentenças que representem um único raciocínio ou contexto. Um bloco comum deve ter várias frases. Apenas frases de extremo impacto (punchlines) devem ser blocos curtos e isolados.
2. NUNCA Alucinar Tempos: Calcule o start_time_estimate (em segundos) assumindo uma leitura de 2.5 palavras por segundo.
3. emotion_tag: Seja descritivo (ex: "explicação", "quebra de expectativa", "micro cliffhanger", "contextualização").
4. retention_score (0-100): Probabilidade teórica de reter a atenção.
5. dopamine_trigger (0-100): Potencial de recompensa neurológica.
6. drop_risk (0-100): Risco de abandono do vídeo neste momento.

Roteiro:
"""
${safeScriptText}
"""`;

    const narrativeResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash', 
        contents: [{ role: 'user', parts: [{ text: narrativePrompt }] }],
        config: { responseMimeType: "application/json", responseSchema: narrativeSchema, temperature: 0.2 }
    });

    const narrativeData = JSON.parse(narrativeResponse.text || '{"chunks": []}');
    if (!narrativeData.chunks || narrativeData.chunks.length === 0) {
      throw new Error("O Diretor Narrativo falhou ao gerar os blocos.");
    }

    // ==========================================
    // AGENTE 2: DIRETOR DE FOTOGRAFIA E EDIÇÃO
    // ==========================================
    const visualSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        visuals: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              overlay_priority: { type: Type.STRING },
              suggested_overlay_type: { type: Type.STRING, enum: ["cinematic_text", "particle", "fx", "glitch", "heartbeat", "image_pop", "none"] },
              density_weight: { type: Type.INTEGER },
              imagePrompt: { type: Type.STRING, nullable: true }
            },
            required: ['overlay_priority', 'density_weight']
          }
        }
      },
      required: ['visuals']
    };

    const visualPrompt = `Você é o "Diretor de Fotografia e Edição Minimalista".
Abaixo está o mapeamento psicológico feito pelo Diretor Narrativo para um vídeo.
Sua missão é atuar como um Orquestrador Invisível e inteligente. O objetivo não é preencher a tela, mas REFORÇAR a mensagem APENAS quando for estritamente necessário.

Regras de Ouro (Minimalismo Estratégico):
1. O Silêncio Visual ("none") é o seu padrão e a sua ferramenta mais valiosa. Cerca de 70% a 80% do vídeo NÃO deve ter overlays.
2. Seja crítico: "Isso está redundante?" Se a informação já está clara apenas na fala do apresentador, NÃO use overlays.
3. Escolha efeitos VISUAIS (como "particle", "fx", "image_pop") apenas para momentos de alto impacto, clímax ou para gerar credibilidade profunda.
4. "cinematic_text" deve ser reservado APENAS para palavras-chave absolutas ou punchlines que merecem destaque, e não para repetir frases inteiras.
5. priority: "critical", "high", "medium", "low", "none". Avalie com extremo rigor. Se for "none", coloque prioridade "none".
6. Se escolher "image_pop", preencha 'imagePrompt' com um prompt fotorealista e curto em inglês para gerar a imagem B-Roll.

Tipos de Overlay Disponíveis:
- "none" (Silêncio Visual - MODO PADRÃO. Use para dar respiro e focar no apresentador na maioria do tempo)
- "cinematic_text" (Raro. Apenas para palavras-chave memoráveis)
- "particle" (Momentos mágicos ou de curiosidade profunda)
- "fx" (Impacto explosivo, revelação chocante)
- "glitch" (Tensão extrema, quebra de expectativa brusca)
- "heartbeat" (Micro cliffhangers, tensão silenciosa e contínua)
- "image_pop" (Exibir imagem B-Roll indispensável)

Mapa Narrativo:
${JSON.stringify(narrativeData.chunks, null, 2)}`;

    const visualResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash', 
        contents: [{ role: 'user', parts: [{ text: visualPrompt }] }],
        config: { responseMimeType: "application/json", responseSchema: visualSchema, temperature: 0.3 }
    });

    const visualData = JSON.parse(visualResponse.text || '{"visuals": []}');

    // ==========================================
    // MERGE: Juntando o trabalho dos dois diretores
    // ==========================================
    const mergedTimeline = narrativeData.chunks.map((chunk: any, index: number) => {
      const visual = visualData.visuals[index] || {};
      return {
        ...chunk,
        overlay_priority: visual.overlay_priority || 'none',
        suggested_overlay_type: visual.suggested_overlay_type === 'none' ? null : (visual.suggested_overlay_type || null),
        density_weight: visual.density_weight || 0,
        imagePrompt: visual.imagePrompt || chunk.text_snippet // fallback
      };
    });

    return NextResponse.json({ timeline: mergedTimeline });

  } catch (error: any) {
    console.error("Falha ao analisar roteiro na arquitetura Multi-Agente:", error);
    return NextResponse.json({ 
      error: 'Falha ao analisar roteiro na IA (Multi-Agente)', 
      details: error.message 
    }, { status: 500 });
  }
}
