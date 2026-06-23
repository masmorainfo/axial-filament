import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

export async function POST(request: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const body = await request.json();
    const prompt = body.prompt;
    const hfToken = body.hfToken || process.env.HUGGINGFACE_API_KEY;
    const unsplashKey = body.unsplashKey || process.env.UNSPLASH_ACCESS_KEY;
    const siliconflowKey = body.siliconflowKey || process.env.SILICONFLOW_API_KEY;
    const mode = body.mode;

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt vazio' }, { status: 400 });
    }

    if (mode === 'factual') {
      try {
        let imageUrl = '';
        console.log(`Buscando factual_asset para: ${prompt}`);
        
        // 1. Tenta Wikipedia API
        const wikiRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&piprop=original&titles=${encodeURIComponent(prompt)}`);
        if (wikiRes.ok) {
          const wikiData = await wikiRes.json();
          const pages = wikiData.query?.pages;
          if (pages) {
            const pageId = Object.keys(pages)[0];
            if (pageId !== '-1' && pages[pageId].original?.source) {
              imageUrl = pages[pageId].original.source;
              console.log("Encontrado na Wikipedia:", imageUrl);
            }
          }
        }
        
        // 2. Fallback para Unsplash se não achar na Wiki
        if (!imageUrl && unsplashKey) {
          console.log("Fallback para Unsplash...");
          const unsplashRes = await fetch(`https://api.unsplash.com/photos/random?query=${encodeURIComponent(prompt)}&orientation=landscape&client_id=${unsplashKey}`);
          if (unsplashRes.ok) {
            const unsplashData = await unsplashRes.json();
            imageUrl = unsplashData.urls.regular;
          }
        }

        if (imageUrl) {
          // Download the image buffer
          const imgRes = await fetch(imageUrl);
          if (imgRes.ok) {
            const arrayBuffer = await imgRes.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            
            // Módulo Anti-Direitos Autorais (Fair Use Transform)
            let processedBuffer = buffer;
            const dir = path.join(process.cwd(), 'public', 'assets', 'factual');
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            
            const safeName = prompt.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            const filename = `${safeName}_${Date.now()}.webp`;
            const filePath = path.join(dir, filename);
            let finalUrl = `/assets/factual/${filename}`;
            let transformedByFal = false;

            if (body.falKey) {
               try {
                  console.log("Aplicando filtro Anti-Copyright Premium via Fal.ai...");
                  const base64Data = buffer.toString('base64');
                  const dataUri = `data:image/jpeg;base64,${base64Data}`;
                  
                  // Estética baseada no skill 'taste' (Angelcore / Cloud-trance)
                  const falPrompt = "same scene but highly stylized, iridescent crystalline bokeh, ethereal glow, molten-gold ember bloom, hyperpop angelcore, cinematic, high contrast, artwork, stylized filter, no text";
                  
                  const falResponse = await fetch("https://queue.fal.run/fal-ai/nano-banana-2", {
                     method: "POST",
                     headers: {
                        "Authorization": `Key ${body.falKey}`,
                        "Content-Type": "application/json"
                     },
                     body: JSON.stringify({
                        prompt: falPrompt,
                        image_url: dataUri,
                        image_size: "landscape_16_9",
                        guidance_scale: 5.5,
                        num_images: 1
                     })
                  });
                  
                  if (falResponse.ok) {
                     const falData = await falResponse.json();
                     // Fal.ai endpoints return async queue ID or direct result if queue finishes fast,
                     // but usually we should use the synchronous endpoint or poll. 
                     // Assuming synchronous URL for nano-banana-2 is "https://fal.run/fal-ai/nano-banana-2"
                  }

                  // Actually, let's use the sync endpoint: https://fal.run/...
                  const syncFalResponse = await fetch("https://fal.run/fal-ai/nano-banana-2", {
                     method: "POST",
                     headers: {
                        "Authorization": `Key ${body.falKey}`,
                        "Content-Type": "application/json"
                     },
                     body: JSON.stringify({
                        prompt: falPrompt,
                        image_url: dataUri,
                        image_size: "landscape_16_9",
                        guidance_scale: 5.5,
                        num_images: 1
                     })
                  });

                  if (syncFalResponse.ok) {
                     const falData = await syncFalResponse.json();
                     if (falData.images && falData.images[0]?.url) {
                        finalUrl = falData.images[0].url;
                        transformedByFal = true;
                        console.log("Anti-copyright aplicado com sucesso via Fal.ai:", finalUrl);
                     }
                  } else {
                     console.log("Falha no Fal.ai, caindo para filtro Sharp:", await syncFalResponse.text());
                  }
               } catch (e) {
                  console.error("Erro no Fal.ai, caindo para filtro Sharp:", e);
               }
            }

            if (!transformedByFal) {
               // Fallback: Módulo Anti-Direitos Autorais Básico com Sharp
               const image = sharp(buffer);
               const metadata = await image.metadata();
               const width = metadata.width || 1024;
               const height = metadata.height || 1024;
               
               const cropX = Math.floor(width * 0.05);
               const cropY = Math.floor(height * 0.05);
               const cropW = Math.floor(width * 0.90);
               const cropH = Math.floor(height * 0.90);

               processedBuffer = await image
                 .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
                 .flop() 
                 .tint({ r: 160, g: 130, b: 255 }) // Tom roxo/rosa (Angelcore / Vaporwave)
                 .modulate({
                   brightness: 1.15, 
                   saturation: 1.40  
                 })
                 .blur(1) // Desfoque leve para quebrar algoritmos de copyright
                 .webp({ quality: 75 }) 
                 .toBuffer();
                 
               fs.writeFileSync(filePath, processedBuffer);
            }
            
            return NextResponse.json({ 
              success: true, 
              imageUrl: finalUrl,
              source: transformedByFal ? 'factual_fal_ai' : 'factual_auto'
            });
          }
        }

        return NextResponse.json({ error: 'Nenhuma correspondência exata de imagem encontrada na Wikipedia ou Unsplash' }, { status: 404 });
      } catch (e: any) {
        console.error("Erro no fluxo factual:", e);
        return NextResponse.json({ error: 'Erro ao processar imagem factual', details: e.message }, { status: 500 });
      }
    }

    if (mode === 'unsplash') {
      if (unsplashKey) {
        try {
          const unsplashRes = await fetch(`https://api.unsplash.com/photos/random?query=${encodeURIComponent(prompt)}&orientation=landscape&client_id=${unsplashKey}`);
          if (unsplashRes.ok) {
            const data = await unsplashRes.json();
            return NextResponse.json({ success: true, imageUrl: data.urls.regular, source: 'unsplash' });
          } else {
            console.log("Aviso: Falha na API do Unsplash. Caindo para IA.");
          }
        } catch (e) {
          console.log("Erro ao buscar no Unsplash:", e);
        }
      } else {
        console.log("Aviso: Chave do Unsplash não configurada. Caindo para IA.");
      }
    }

    // 1. Otimiza o prompt usando LLM para garantir qualidade
    let finalPrompt = prompt;
    try {
      const enhancementPrompt = `Você é um engenheiro de prompts especialista em imagens fotorealistas. A partir da ideia base abaixo, crie um prompt em inglês, adicione descritores como: cinematic lighting, highly detailed. Retorne APENAS o prompt em inglês. Ideia Base: "${prompt}"`;
      const enhancedResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: enhancementPrompt,
        config: { temperature: 0.7 }
      });
      finalPrompt = enhancedResponse.text?.trim() || prompt;
    } catch (llmError: any) {
      console.log("Aviso: Falha ao aprimorar o prompt. Usando original.");
    }

    let togetherErrorDetails = "";

    // 1.5 Tenta gerar com Together.ai se a chave estiver presente (usando a variavel siliconflowKey reaproveitada)
    if (siliconflowKey && siliconflowKey.trim().length > 0) {
      try {
        console.log("Usando Together.ai API para gerar imagem...");
        const tgResponse = await fetch("https://api.together.xyz/v1/images/generations", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${siliconflowKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "black-forest-labs/FLUX.1-schnell",
            prompt: finalPrompt,
            steps: 4,
            n: 1,
            height: 1024,
            width: 1024
          })
        });

        if (tgResponse.ok) {
          const tgData = await tgResponse.json();
          const imageUrl = tgData.data?.[0]?.url;
          const b64Data = tgData.data?.[0]?.b64_json;
          
          if (imageUrl) {
            return NextResponse.json({ success: true, imageUrl: imageUrl, enhancedPrompt: finalPrompt, source: 'togetherai' });
          } else if (b64Data) {
            const dataUri = `data:image/jpeg;base64,${b64Data}`;
            return NextResponse.json({ success: true, imageUrl: dataUri, enhancedPrompt: finalPrompt, source: 'togetherai' });
          } else {
             console.error("Together.ai não devolveu imagem no JSON:", tgData);
             togetherErrorDetails = "Together.ai não devolveu imagem no JSON.";
          }
        } else {
          const errorText = await tgResponse.text().catch(() => '');
          console.error("Erro na API do Together.ai:", tgResponse.status, errorText);
          togetherErrorDetails = `Status ${tgResponse.status}: ${errorText}`;
        }
      } catch (tgError: any) {
        console.error("Erro de rede no Together.ai:", tgError);
        togetherErrorDetails = `Erro de rede: ${tgError.message}`;
      }
    }

    // 2. Tenta gerar imagem com HuggingFace se o token estiver presente
    if (hfToken && hfToken.trim().length > 0) {
      // (código do HuggingFace inalterado)
      try {
        console.log("Usando HuggingFace API para gerar imagem...");
        const randomSeed = Math.floor(Math.random() * 1000000);
        const uniquePrompt = `${finalPrompt}, highly detailed, variation ${randomSeed}`;
        
        let hfResponse;
        let attempts = 0;
        const maxAttempts = 5;
        // Modelo topo de linha que fica ligado mais frequentemente:
        const modelUrl = "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0"; 

        while (attempts < maxAttempts) {
          hfResponse = await fetch(modelUrl, {
            headers: {
              Authorization: `Bearer ${hfToken}`,
              "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify({ 
              inputs: uniquePrompt, 
              parameters: { seed: randomSeed }
            }),
          });

          if (hfResponse.ok) {
            const arrayBuffer = await hfResponse.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const base64Data = buffer.toString('base64');
            const dataUri = `data:image/jpeg;base64,${base64Data}`;
            return NextResponse.json({ success: true, imageUrl: dataUri, enhancedPrompt: finalPrompt, source: 'huggingface' });
          } else if (hfResponse.status === 503) {
            // Model is loading
            const errorData = await hfResponse.json().catch(() => ({}));
            const waitTime = errorData.estimated_time ? Math.min(errorData.estimated_time * 1000, 10000) : 4000;
            console.log(`Modelo carregando. Aguardando ${waitTime}ms... (Tentativa ${attempts + 1})`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            attempts++;
          } else {
            // Algum outro erro (ex: 401 Unauthorized se a chave for inválida)
            console.log("Erro no HuggingFace (não foi 503):", hfResponse.status);
            break;
          }
        }
      } catch (hfError: any) {
         console.error("Erro interno HuggingFace:", hfError);
      }
    }

    // 3. Se chegou aqui, todas as tentativas (Together e HF) falharam ou não tinham chave
    console.error("Nenhuma IA de imagem configurada ou disponível conseguiu gerar.");
    return NextResponse.json({ 
      error: 'Falha ao conectar com Together AI', 
      details: togetherErrorDetails || 'A chave não foi configurada ou a API bloqueou.'
    }, { status: 400 });

  } catch (error: any) {
    console.error("Falha fatal ao gerar imagem:", error);
    return NextResponse.json({ error: 'Falha fatal ao gerar imagem', details: error.message }, { status: 500 });
  }
}
