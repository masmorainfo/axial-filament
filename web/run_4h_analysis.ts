import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import dotenv from 'dotenv';

// Load .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const scriptPath = "C:\\AI\\sistema orvelay\\roteiro 4h.txt";
const outputPath = path.resolve(process.cwd(), "public/exports/teleprompter.json");

async function analyzeChunk(chunkText: string, chunkIndex: number) {
  console.log(`\n--- Analisando Bloco ${chunkIndex + 1} (${chunkText.length} caracteres) ---`);
  
  // 1. DIRETOR NARRATIVO
  const narrativeSchema = {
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

Roteiro:
"""
${chunkText}
"""`;

  console.log("-> Executando Diretor Narrativo...");
  const narrativeResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash', 
      contents: [{ role: 'user', parts: [{ text: narrativePrompt }] }],
      config: { responseMimeType: "application/json", responseSchema: narrativeSchema, temperature: 0.2 }
  });

  const narrativeData = JSON.parse(narrativeResponse.text || '{"chunks": []}');
  
  if (!narrativeData.chunks || narrativeData.chunks.length === 0) {
    console.warn(`Aviso: O Diretor Narrativo falhou para o bloco ${chunkIndex + 1}`);
    return [];
  }

  // 2. DIRETOR VISUAL
  const visualSchema = {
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
            short_title: { type: Type.STRING, nullable: true }
          },
          required: ['overlay_priority', 'density_weight']
        }
      }
    },
    required: ['visuals']
  };

  const visualPrompt = `Você é o "Diretor de Fotografia e Edição".
Abaixo está o mapeamento psicológico feito pelo Diretor Narrativo para um vídeo.
Sua missão é atuar como um Orquestrador Proativo. O objetivo é sugerir a melhor opção visual para CADA BLOCO, pecando pelo excesso, pois o usuário fará a curadoria manual depois.

Regras de Ouro (Proatividade Visual):
1. SUGESTÃO PROATIVA: Você DEVE sugerir um overlay (diferente de "none") para quase TODOS os blocos. Tente sempre achar a correspondência perfeita. Use "none" apenas se o bloco for um suspiro ou transição irrelevante.
2. PROIBIÇÃO DE SILÊNCIO: É ESTRITAMENTE PROIBIDO retornar "none" para blocos marcados como "gancho_inicial", "choque", "revelacao", "victory" ou "conflito". Eles DEVEM ter um efeito visual.
3. priority: Classifique a prioridade real do efeito ("critical", "high", "medium", "low").
4. MAPEAMENTO EMOCIONAL-VISUAL (Exemplos):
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
8. CAMADA DE AUTORIDADE (Factual / Premium): Se o bloco for "factual_asset" ou "contextual_premium", você DEVE preencher 'imagePrompt' APENAS com o Nome Real da entidade. É sua obrigação VERIFICAR internamente a exatidão do nome ou termo (livro, autor, evento histórico) antes de sugerir. O sistema automatizado usará exatamente o que você escrever para buscar as fontes na internet. Não chute termos genéricos. Utilize o termo exato e correto (Ex: "Zack Magiezi", "Mona Lisa", "Friedrich Nietzsche").

Mapa Narrativo:
${JSON.stringify(narrativeData.chunks, null, 2)}`;

  console.log("-> Executando Diretor Visual...");
  const visualResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash', 
      contents: [{ role: 'user', parts: [{ text: visualPrompt }] }],
      config: { responseMimeType: "application/json", responseSchema: visualSchema, temperature: 0.4 }
  });

  const visualData = JSON.parse(visualResponse.text || '{"visuals": []}');

  // 3. MERGE
  const mergedTimeline = narrativeData.chunks.map((chunk: any, index: number) => {
    const visual = visualData.visuals[index] || {};
    return {
      ...chunk,
      overlay_priority: visual.overlay_priority || 'none',
      suggested_overlay_type: visual.suggested_overlay_type === 'none' ? null : (visual.suggested_overlay_type || null),
      density_weight: visual.density_weight || 0,
      imagePrompt: visual.imagePrompt || chunk.text_snippet,
      short_title: visual.short_title ? visual.short_title.toUpperCase() : null
    };
  });

  console.log(`-> Concluído bloco ${chunkIndex + 1}. Gerados ${mergedTimeline.length} itens.`);
  return mergedTimeline;
}

async function run() {
  console.log("Lendo roteiro 4h...");
  if (!fs.existsSync(scriptPath)) {
    console.error("Arquivo não encontrado:", scriptPath);
    process.exit(1);
  }

  const content = fs.readFileSync(scriptPath, 'utf8');
  
  // Dividir o roteiro em pedaços de ~10000 caracteres
  const paragraphs = content.split(/\n\s*\n/);
  const chunks = [];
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

  console.log(`Roteiro dividido em ${chunks.length} partes para processamento...`);
  
  let finalTimeline: any[] = [];
  let currentTimeOffset = 0;

  for (let i = 0; i < chunks.length; i++) {
    try {
      const chunkTimeline = await analyzeChunk(chunks[i], i);
      
      // Ajustar os start_time_estimate para serem sequenciais, assumindo que cada chunk
      // começa onde o anterior parou (embora o start_time_estimate seja muitas vezes relativo).
      // Na verdade, o Orquestrador avança com base na voz, não no tempo exato, então
      // o tempo é só uma estimativa para renderização.
      // O ideal é somar um offset ao tempo de cada item.
      if (chunkTimeline.length > 0) {
        // Encontra o último tempo do chunk anterior
        const lastTime = finalTimeline.length > 0 ? finalTimeline[finalTimeline.length - 1].start_time_estimate : 0;
        
        chunkTimeline.forEach(item => {
           // Adiciona um gap artificial ou recalcula com base na quantidade de palavras, mas
           // vamos apenas somar o lastTime como base se o gemini zerou o relógio pro chunk.
           // Se o Gemini manteve incremental, não precisamos somar. Vamos assumir que zerou.
           item.start_time_estimate += lastTime + 5; // +5s de margem entre blocos
           finalTimeline.push(item);
        });
      }
    } catch (err) {
      console.error(`Falha no bloco ${i + 1}:`, err);
      // Continua para o próximo
    }
  }

  console.log(`\nAnálise finalizada! Gerados ${finalTimeline.length} gatilhos no total.`);
  
  fs.writeFileSync(outputPath, JSON.stringify({ timeline: finalTimeline }, null, 2));
  console.log(`Salvo em ${outputPath}`);
}

run();
