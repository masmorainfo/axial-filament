import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { enableTailwind } from '@remotion/tailwind-v4';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startRender() {
  const customPayloadPath = process.argv[2];
  const payloadPath = customPayloadPath ? path.resolve(customPayloadPath) : path.resolve(__dirname, 'payload.json');
  
  if (!fs.existsSync(payloadPath)) {
    console.error(`Payload não encontrado no caminho: ${payloadPath}`);
    process.exit(1);
  }

  const payloadContent = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
  const timeline = payloadContent.timeline;
  
  if (!timeline || timeline.length === 0) {
    console.error("Timeline vazia!");
    process.exit(1);
  }

  console.log('Iniciando empacotamento do Webpack do Remotion com Tailwind...');
  const bundleLocation = await bundle({
    entryPoint: path.resolve(__dirname, './src/index.ts'),
    webpackOverride: (config) => enableTailwind(config),
  });

  const exportDir = path.resolve(__dirname, '../../web/public/exports');
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  // Processamento em Lotes (Batching) para máxima velocidade
  const BATCH_SIZE = 4; // Ajuste este número dependendo do poder da CPU (4 é agressivo mas muito rápido)
  
  const manifest = []; // Coleção de metadados para o Orquestrador Autônomo
  
  for (let i = 0; i < timeline.length; i += BATCH_SIZE) {
    const batch = timeline.slice(i, i + BATCH_SIZE);
    console.log(`\n--- Processando Lote ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} overlays em paralelo) ---`);

    const batchPromises = batch.map(async (item, batchIndex) => {
      const globalIndex = i + batchIndex;
      
      const isolatedItem = { ...item, start_time_estimate: 0 };
      
      // If the imageUrl starts with /assets, it means it's a relative path from the Next.js public directory
      if (isolatedItem.customImageUrl && isolatedItem.customImageUrl.startsWith('/')) {
        isolatedItem.customImageUrl = `http://localhost:3000${isolatedItem.customImageUrl}`;
      }

      const isolatedPayload = { timeline: [isolatedItem] };

      const composition = await selectComposition({
        serveUrl: bundleLocation,
        id: 'MainTimeline',
        inputProps: isolatedPayload,
      });

      composition.durationInFrames = 120; 

      const safeTag = item.emotion_tag.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const safeType = (item.suggested_overlay_type || 'none').replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const fileName = `${Date.now()}_${String(globalIndex + 1).padStart(2, '0')}_${safeTag}_${safeType}.webm`;
      const outputPath = path.join(exportDir, fileName);

      await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec: 'vp8', 
        imageFormat: 'png', // Revertido para PNG porque WebP falhou validação de combinação de pixelFormat yuva420p
        outputLocation: outputPath,
        inputProps: isolatedPayload,
        pixelFormat: 'yuva420p',
        concurrency: 2, // Evita OOM e contenção dividindo as threads do Chromium
        onProgress: ({ progress }) => {
          const p = Math.round(progress * 100);
          if (p === 100) process.stdout.write(`[✓ Item ${globalIndex + 1}] `);
        },
      });

      return {
        id_overlay: `${String(globalIndex + 1).padStart(2, '0')}_${safeTag}_${safeType}`,
        video_path: `/exports/${fileName}`,
        anchor_text: item.text_snippet,
        emotion_tag: item.emotion_tag,
        order: globalIndex + 1
      };
    });

    const batchResults = await Promise.all(batchPromises);
    
    // Imprime as notificações de conclusão para o servidor Node capturar e guarda no manifesto
    batchResults.forEach(result => {
      manifest.push(result);
      console.log(`\n__VIDEO_EXPORTED__:${path.basename(result.video_path)}`);
    });
  }

  // Gera o manifesto JSON para o Orquestrador Autônomo (OAC)
  const manifestPath = path.join(exportDir, 'live_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({ version: "1.0", overlays: manifest }, null, 2), 'utf8');
  console.log(`\nManifesto salvo em: ${manifestPath}`);

  console.log(`\nTodos os ${timeline.length} vídeos foram renderizados com sucesso!`);
}

startRender().catch(err => {
  console.error("\nErro fatal na renderização:");
  console.error(err);
  process.exit(1);
});
