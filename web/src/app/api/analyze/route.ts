import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import fs from 'fs';
import path from 'path';

// Aumenta o tempo máximo de execução da rota para suportar roteiros de 4 horas
export const maxDuration = 300; 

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
          drop_risk: { type: Type.INTEGER },
          phonetic_replacements: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                phonetic: { type: Type.STRING }
              },
              required: ['original', 'phonetic']
            }
          }
        },
        required: ['start_time_estimate', 'text_snippet', 'emotion_tag', 'retention_score', 'dopamine_trigger', 'drop_risk']
      }
    }
  },
  required: ['chunks']
};

const visualSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    visuals: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          overlay_priority: { type: Type.STRING },
          suggested_overlay_type: { type: Type.STRING, enum: ["cinematic_text", "particle", "fx", "glitch", "heartbeat", "image_pop", "alert", "victory", "none", "slow_zoom", "vignette", "warm_glow", "b_roll", "liquid_glass", "factual_asset", "contextual_premium"] },
          density_weight: { type: Type.INTEGER },
          imagePrompt: { type: Type.STRING, nullable: true },
          short_title: { type: Type.STRING, nullable: true },
          editorial_justification: { type: Type.STRING, nullable: true }
        },
        required: ['overlay_priority', 'density_weight', 'suggested_overlay_type']
      }
    }
  },
  required: ['visuals']
};

export async function POST(request: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const { script_text } = await request.json();

    if (!script_text) {
      return NextResponse.json({ error: 'Roteiro vazio' }, { status: 400 });
    }

    // Em vez de truncar, dividimos em blocos de 10.000 caracteres
    const paragraphs = script_text.split(/\n\s*\n/);
    const chunks: string[] = [];
    let currentChunk = "";

    for (const p of paragraphs) {
      if (currentChunk.length + p.length > 10000) {
        chunks.push(currentChunk);
        currentChunk = p;
      } else {
        currentChunk += "\n\n" + p;
      }
    }
    if (currentChunk) chunks.push(currentChunk);

    let finalTimeline: any[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunkText = chunks[i];
      
      const narrativePrompt = `Você é o "Diretor Narrativo Especialista em Retenção no TikTok".
Sua missão é fatiar o roteiro em blocos lógicos baseados na progressão do discurso.
NÃO tome decisões visuais ou de edição. Foque apenas na psicologia da retenção.

Regras Críticas:
1. AGRUPE IDEIAS: Não fatie o roteiro a cada vírgula. Um "bloco" é uma unidade de raciocínio ou um pico emocional. Apenas frases de extremo impacto (punchlines) devem ser isoladas.
2. NUNCA Alucinar Tempos: Calcule o start_time_estimate (em segundos) assumindo uma leitura de 2.5 palavras por segundo.
3. emotion_tag ESTREITA: Você DEVE usar estritamente uma destas opções: "gancho_inicial", "suspense", "humor", "tristeza", "choque", "curiosidade", "revelacao", "conflito", "ansiedade", "explicacao", "reflexao", "acolhimento", "quebra_expectativa", "narrativa", "pausa_dramatica", "interacao_profunda", "verdade_dura".
4. ZONA DE GANCHO: Os primeiros 3-5 segundos do vídeo (primeiro ou segundo bloco) devem ter dopamine_trigger > 80 e drop_risk > 80. Trate-os como "gancho_inicial" ou "choque".
5. retention_score (0-100): Probabilidade teórica de reter a atenção.
6. dopamine_trigger (0-100): Potencial de recompensa neurológica.
7. drop_risk (0-100): Risco de abandono do vídeo neste momento.
8. phonetic_replacements: Se o bloco contiver nomes próprios, cidades ou termos estrangeiros com pronúncia não-óbvia em português (ex: inglês, alemão, francês, japonês), crie um guia de pronúncia aportuguesada. Exemplo -> original: "Haruki Murakami", phonetic: "Rarruqui Muracâmi". Se não houver necessidade, retorne um array vazio.

Roteiro:
"""
${chunkText}
"""`;

      const narrativeResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash', 
          contents: [{ role: 'user', parts: [{ text: narrativePrompt }] }],
          config: { responseMimeType: "application/json", responseSchema: narrativeSchema, temperature: 0.2 }
      });

      const narrativeData = JSON.parse(narrativeResponse.text || '{"chunks": []}');
      if (!narrativeData.chunks || narrativeData.chunks.length === 0) continue;

      const visualPrompt = `Você é o "Diretor de Fotografia e Edição".
Abaixo está o mapeamento psicológico feito pelo Diretor Narrativo para um vídeo.
Sua missão é atuar como um Orquestrador Proativo e DIRETOR EDITORIAL. O objetivo é sugerir a melhor opção visual para CADA BLOCO, pecando pelo excesso, pois o usuário fará a curadoria manual depois.

Regras de Ouro (Proatividade Visual):
1. SUGESTÃO OBRIGATÓRIA: Você DEVE sugerir um overlay (NUNCA use "none" ou null) para TODOS os blocos. TODO bloco sem exceção deve ter um efeito visual atribuído.
2. priority: Classifique a prioridade real do efeito ("critical", "high", "medium", "low").
3. MOMENTOS DE OURO (Contextual Premium): Como Diretor Editorial, analise a timeline e identifique APENAS OS 1 OU 2 BLOCOS MÁXIMOS onde a retenção e o risco de drop são mais altos. Nesses "Momentos de Ouro", você deve usar o tipo "contextual_premium". 
   - Esta é a sua decisão editorial de onde o vídeo precisa de um elemento real, de alta estética, que traga credibilidade máxima ao invés de inteligência artificial genérica.
   - Sempre que usar "contextual_premium", você OBRIGATORIAMENTE deve preencher o campo 'editorial_justification' com uma frase curta (Ex: "Pico de conflito narrativo que exige quebra de padrão visual e foco absoluto").
4. MAPEAMENTO EMOCIONAL-VISUAL (Exemplos para o restante):
   - "gancho_inicial" -> "alert" ou "cinematic_text" (Prender a atenção imediata)
   - "choque" / "conflito" / "verdade_dura" -> "glitch" ou "fx" (Tensão visual)
   - "curiosidade" / "revelacao" / "quebra_expectativa" -> "particle" ou "image_pop"
   - "suspense" / "ansiedade" -> "heartbeat"
   - "humor" / "explicacao" -> "cinematic_text" ou "image_pop"
   - "narrativa" -> "b_roll"
   - "reflexao" -> "slow_zoom"
   - "acolhimento" -> "warm_glow"
   - "pausa_dramatica" -> "vignette"
   - Momentos de alto valor ou finalização épica -> "victory"
5. "cinematic_text" deve focar na palavra-chave mais forte do bloco.
6. DIRETRIZ DE B-ROLL: Se escolher "image_pop" ou "b_roll", preencha 'imagePrompt' com um prompt fotorealista de altíssima qualidade em INGLÊS. Ex: "cinematic, hyper-detailed, dramatic lighting, 8k, [tema]".
7. short_title: Usado para "victory", "alert" ou "glitch". DEVE SER UM GANCHO mental de 1 a 3 palavras MÁXIMO, ESCRITO EM CAIXA ALTA. Ex: "O SEGREDO", "RISCO MÁXIMO". Deixe null para os outros tipos.
8. CAMADA DE AUTORIDADE (Factual / Premium): Se o bloco for "factual_asset" ou "contextual_premium", você DEVE preencher 'imagePrompt' APENAS com o Nome Real da entidade (Ex: "Zack Magiezi", "Mona Lisa", "Friedrich Nietzsche"). Não use formatações como [ATÍVO_REAL...], apenas o nome limpo para que a API da Wikipedia consiga buscar a imagem real.

Tipos de Overlay Disponíveis (ESCOLHA UM DELES OBRIGATORIAMENTE PARA CADA BLOCO):
- "cinematic_text" (Palavras-chave memoráveis)
- "particle" (Magia, descobrimento)
- "fx" (Revelação chocante)
- "glitch" (Tensão extrema)
- "heartbeat" (Micro cliffhangers)
- "image_pop" (Imagem B-Roll indispensável)
- "alert" (Atenção lateral, dados)
- "victory" (Ouro absoluto, prestígio premium)
- "slow_zoom" (Reflexão pura)
- "vignette" (Pausa Dramática)
- "warm_glow" (Acolhimento)
- "b_roll" (Narrativa / Doc)
- "liquid_glass" (Efeito Vidro Líquido)
- "factual_asset" (Ativo Real/Factual menor)
- "contextual_premium" (DECISÃO EDITORIAL MÁXIMA: 1 ou 2 por vídeo. Elemento real + Estética ultra premium)

Mapa Narrativo:
${JSON.stringify(narrativeData.chunks, null, 2)}`;

      const visualResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash', 
          contents: [{ role: 'user', parts: [{ text: visualPrompt }] }],
          config: { responseMimeType: "application/json", responseSchema: visualSchema, temperature: 0.4 }
      });

      const visualData = JSON.parse(visualResponse.text || '{"visuals": []}');

      const mergedTimeline = narrativeData.chunks.map((chunk: any, index: number) => {
        const visual = visualData.visuals[index] || {};
        return {
          ...chunk,
          overlay_priority: visual.overlay_priority || 'none',
          suggested_overlay_type: (!visual.suggested_overlay_type || visual.suggested_overlay_type === 'none') ? 'cinematic_text' : visual.suggested_overlay_type,
          density_weight: visual.density_weight || 0,
          imagePrompt: visual.imagePrompt || chunk.text_snippet,
          short_title: visual.short_title ? visual.short_title.toUpperCase() : null,
          editorial_justification: visual.editorial_justification || null,
          phonetic_replacements: chunk.phonetic_replacements || []
        };
      });

      const lastTime = finalTimeline.length > 0 ? finalTimeline[finalTimeline.length - 1].start_time_estimate : 0;
      mergedTimeline.forEach((item: any) => {
          item.start_time_estimate += lastTime + 5;
          finalTimeline.push(item);
      });
    }

    let premiumBlocks = finalTimeline
      .map((item, index) => ({ ...item, originalIndex: index }))
      .filter(item => item.suggested_overlay_type === 'contextual_premium');

    if (premiumBlocks.length > 2) {
      premiumBlocks.sort((a, b) => (b.drop_risk || 0) - (a.drop_risk || 0));
      const extraBlocks = premiumBlocks.slice(2);
      premiumBlocks = premiumBlocks.slice(0, 2);
      
      extraBlocks.forEach(block => {
        finalTimeline[block.originalIndex].suggested_overlay_type = 'b_roll';
      });
    }

    if (premiumBlocks.length > 0) {
      try {
        const tasksDir = path.join(process.cwd(), '.tasks');
        if (!fs.existsSync(tasksDir)) fs.mkdirSync(tasksDir, { recursive: true });
        
        const taskId = `task_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const taskFile = path.join(tasksDir, `${taskId}.json`);
        
        fs.writeFileSync(taskFile, JSON.stringify({
          taskId,
          premiumBlocks,
          falKey: process.env.FAL_KEY || ''
        }, null, 2));
        console.log(`[Analyze] Tarefa de vídeo background criada: ${taskId} (${premiumBlocks.length} blocos premium)`);
      } catch (err) {
        console.error('[Analyze] Erro ao criar tarefa de vídeo:', err);
      }
    }

    return NextResponse.json({ timeline: finalTimeline });

  } catch (error: any) {
    console.error("Falha ao analisar roteiro:", error);
    return NextResponse.json({ error: 'Falha ao analisar roteiro na IA', details: error.message }, { status: 500 });
  }
}
