import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(request: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const body = await request.json();
    const prompt = body.prompt;
    const hfToken = body.hfToken || process.env.HUGGINGFACE_API_KEY;
    const unsplashKey = body.unsplashKey || process.env.UNSPLASH_ACCESS_KEY;
    const mode = body.mode;

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt vazio' }, { status: 400 });
    }

    let imageGenerated = false;

    if (mode === 'unsplash') {
      if (unsplashKey) {
        try {
          const unsplashRes = await fetch(`https://api.unsplash.com/photos/random?query=${encodeURIComponent(prompt)}&orientation=landscape&client_id=${unsplashKey}`);
          if (unsplashRes.ok) {
            const data = await unsplashRes.json();
            return NextResponse.json({ success: true, imageUrl: data.urls.regular, source: 'unsplash' });
          } else {
            console.log("Aviso: Falha na API do Unsplash (cota excedida?). Caindo para fallback de IA.");
          }
        } catch (e) {
          console.log("Erro ao buscar no Unsplash:", e);
        }
      } else {
        console.log("Aviso: Chave do Unsplash não configurada. Caindo para fallback de IA.");
      }
    }

    // 1. Otimiza o prompt usando LLM para garantir qualidade cinematográfica
    let finalPrompt = prompt;
    try {
      const enhancementPrompt = `Você é um engenheiro de prompts especialista em imagens fotorealistas e cinematográficas.
A partir da ideia base abaixo, crie um prompt de geração de imagem super detalhado em inglês.
Adicione descritores de alta qualidade como: cinematic lighting, 8k resolution, highly detailed, vivid colors, depth of field.
Seja conciso, retorne APENAS o prompt final em inglês, sem explicações.

Ideia Base: "${prompt}"`;

      const enhancedResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: enhancementPrompt,
        config: { temperature: 0.7 }
      });
      
      finalPrompt = enhancedResponse.text?.trim() || prompt;
      console.log("Prompt aprimorado:", finalPrompt);
    } catch (llmError: any) {
      console.log("Aviso: O Gemini falhou ao aprimorar o prompt. Usando original.");
    }

    // 2. Tenta gerar imagem com HuggingFace se o token estiver presente
    if (hfToken && hfToken.trim().length > 0) {
      try {
        console.log("Usando HuggingFace API para gerar imagem...");
        const randomSeed = Math.floor(Math.random() * 1000000);
        const uniquePrompt = `${finalPrompt}, highly detailed, variation ${randomSeed}`;
        
        const hfResponse = await fetch(
          "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0",
          {
            headers: {
              Authorization: `Bearer ${hfToken}`,
              "Content-Type": "application/json",
              "x-use-cache": "0"
            },
            method: "POST",
            body: JSON.stringify({ 
              inputs: uniquePrompt, 
              parameters: { seed: randomSeed },
              options: { use_cache: false } 
            }),
          }
        );

        if (hfResponse.ok) {
          const arrayBuffer = await hfResponse.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const base64Data = buffer.toString('base64');
          const dataUri = `data:image/jpeg;base64,${base64Data}`;
          return NextResponse.json({ success: true, imageUrl: dataUri, enhancedPrompt: finalPrompt, source: 'huggingface' });
        } else {
          console.log("Falha no HuggingFace, caindo para Pollinations. Status:", hfResponse.status);
        }
      } catch (hfError) {
        console.error("Erro HuggingFace:", hfError);
      }
    }

    // 3. Fallback Gratuito (Pollinations.ai)
    try {
      console.log("Usando Fallback Gratuito (Pollinations.ai)...");
      const randomSeed = Math.floor(Math.random() * 1000000);
      const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?width=1024&height=1024&nologo=true&seed=${randomSeed}`;
      
      const imgRes = await fetch(pollinationsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Accept': 'image/jpeg'
        }
      });
      
      if (!imgRes.ok) throw new Error('Falha no fallback de imagem gratuita. Status: ' + imgRes.status);
      
      const arrayBuffer = await imgRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64Data = buffer.toString('base64');
      const dataUri = `data:image/jpeg;base64,${base64Data}`;
      
      return NextResponse.json({ success: true, imageUrl: dataUri, enhancedPrompt: finalPrompt, source: 'pollinations' });
    } catch (pollinationsError) {
      console.error("Falha no Pollinations, usando imagem placeholder de emergência.");
      // Último recurso: Placeholder Genérico para não quebrar o motor de renderização
      const fallbackUrl = "https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1024&auto=format&fit=crop";
      return NextResponse.json({ success: true, imageUrl: fallbackUrl, enhancedPrompt: finalPrompt, source: 'emergency_fallback' });
    }

  } catch (error: any) {
    console.error("Falha fatal ao gerar imagem:", error);
    return NextResponse.json({ error: 'Falha fatal ao gerar imagem', details: error.message }, { status: 500 });
  }
}
