const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');
const { io } = require('socket.io-client');
const { exec } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '.env.local') });
require('dotenv').config(); // Fallback for standard .env

const TASKS_DIR = path.join(__dirname, '.tasks');
const VIDEOS_DIR = path.join(__dirname, 'public', 'assets', 'videos');

// Garante que os diretórios existem
if (!fs.existsSync(TASKS_DIR)) fs.mkdirSync(TASKS_DIR, { recursive: true });
if (!fs.existsSync(VIDEOS_DIR)) fs.mkdirSync(VIDEOS_DIR, { recursive: true });

// Conecta ao servidor WebSocket local
const socket = io('http://localhost:4000');
socket.on('connect', () => {
  console.log('[VideoWorker] Conectado ao Socket Server');
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function processTaskFile(filePath) {
  console.log(`[VideoWorker] Lendo tarefa: ${path.basename(filePath)}`);
  try {
    const rawData = fs.readFileSync(filePath, 'utf8');
    const taskData = JSON.parse(rawData);
    const { taskId, premiumBlocks } = taskData;
    
    // Ler chaves do localStorage é impossível aqui (ambiente Node).
    // O usuário deve ter colocado a FAL_KEY no .env, ou a rota salvou no taskData.
    // Vamos assumir que a rota envia a apiKey do Fal.ai na taskData
    const falKey = taskData.falKey || process.env.FAL_KEY;
    
    if (!falKey) {
      console.error('[VideoWorker] Nenhuma chave da Fal.ai fornecida para a tarefa.');
      fs.unlinkSync(filePath);
      return;
    }

    for (const block of premiumBlocks) {
      console.log(`[VideoWorker] Processando bloco premium na posição ${block.originalIndex}...`);
      
      // 1. Melhorar o prompt
      let finalPrompt = block.text_snippet;
      try {
        const promptEnhance = `Você é um diretor de fotografia de Hollywood especializado em B-roll cinematográfico. Crie um prompt detalhado em INGLÊS para gerar um vídeo de 10-15 segundos. Foco em iluminação, movimento de câmera (ex: slow zoom, pan), textura e clima. Não use texto. Retorne APENAS o prompt. Ideia original: "${block.text_snippet}"`;
        
        const enhancedResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: promptEnhance,
          config: { temperature: 0.7 }
        });
        
        if (enhancedResponse.text) {
          finalPrompt = enhancedResponse.text.trim();
        }
      } catch (err) {
        console.error('[VideoWorker] Falha ao melhorar prompt, usando original.', err);
      }
      
      console.log(`[VideoWorker] Prompt para vídeo: ${finalPrompt}`);
      
      // Emitir que começou
      socket.emit('video_status', { taskId, index: block.originalIndex, status: 'generating' });

      // 2. Chamar Fal.ai (kling-video/v3/pro)
      let videoUrl = null;
      try {
        const response = await fetch("https://queue.fal.run/fal-ai/kling-video/v3/pro/text-to-video", {
          method: "POST",
          headers: {
            "Authorization": `Key ${falKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            prompt: finalPrompt,
            duration: "10",
            aspect_ratio: "9:16"
          })
        });
        
        const responseData = await response.json();
        
        if (!response.ok) {
           throw new Error(JSON.stringify(responseData));
        }

        // Para endpoints em queue, precisamos de poll
        const requestId = responseData.request_id;
        const statusUrl = `https://queue.fal.run/fal-ai/kling-video/v3/pro/text-to-video/requests/${requestId}`;
        
        let completed = false;
        while (!completed) {
          await new Promise(r => setTimeout(r, 5000)); // poll a cada 5s
          const statusRes = await fetch(statusUrl, {
            headers: { "Authorization": `Key ${falKey}` }
          });
          const statusData = await statusRes.json();
          if (statusData.status === 'COMPLETED') {
            videoUrl = statusData.video.url;
            completed = true;
          } else if (statusData.status === 'IN_QUEUE' || statusData.status === 'IN_PROGRESS') {
            console.log(`[VideoWorker] Fal.ai processando... (${statusData.status})`);
          } else {
            throw new Error(`Fal.ai status: ${statusData.status}`);
          }
        }
        
      } catch (err) {
        console.error('[VideoWorker] Erro na geração Fal.ai:', err.message);
        socket.emit('video_status', { taskId, index: block.originalIndex, status: 'error', error: err.message });
        continue;
      }
      
      if (!videoUrl) continue;
      
      // 3. Download do vídeo
      console.log(`[VideoWorker] Baixando vídeo gerado: ${videoUrl}`);
      try {
        const videoRes = await fetch(videoUrl);
        const buffer = await videoRes.arrayBuffer();
        const filename = `premium_${Date.now()}_${block.originalIndex}.mp4`;
        const localPath = path.join(VIDEOS_DIR, filename);
        fs.writeFileSync(localPath, Buffer.from(buffer));
        
        const processedFilename = `processed_${filename}`;
        const processedPath = path.join(VIDEOS_DIR, processedFilename);
        
        console.log(`[VideoWorker] Processando vídeo com FFmpeg (Slomo 1.5x + Fade)...`);
        const ffmpegCmd = `ffmpeg -i "${localPath}" -filter:v "setpts=1.5*PTS,fade=t=in:st=0:d=0.5,fade=t=out:st=14.5:d=0.5" -an "${processedPath}" -y`;
        
        await new Promise((resolve) => {
          exec(ffmpegCmd, (error) => {
            if (error) {
              console.warn(`[VideoWorker] FFmpeg erro, usando arquivo original. Aviso: ${error.message}`);
              fs.renameSync(localPath, processedPath); // fallback
              resolve();
            } else {
              if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
              resolve();
            }
          });
        });
        
        const publicUrl = `/assets/videos/${processedFilename}`;
        
        // 4. Notificar Frontend
        console.log(`[VideoWorker] Vídeo salvo em ${publicUrl}. Notificando UI...`);
        socket.emit('video_ready', {
          taskId,
          index: block.originalIndex,
          videoUrl: publicUrl
        });
      } catch (err) {
        console.error('[VideoWorker] Erro ao baixar ou salvar vídeo:', err);
        socket.emit('video_status', { taskId, index: block.originalIndex, status: 'error', error: 'Falha no download' });
      }
    }
    
    // Remove o arquivo de tarefa após concluir
    fs.unlinkSync(filePath);
    console.log(`[VideoWorker] Tarefa ${taskId} finalizada.`);
    
  } catch (err) {
    console.error(`[VideoWorker] Erro processando task ${filePath}:`, err);
  }
}

// Loop de polling da pasta .tasks
setInterval(() => {
  if (!fs.existsSync(TASKS_DIR)) return;
  const files = fs.readdirSync(TASKS_DIR).filter(f => f.endsWith('.json'));
  for (const file of files) {
    const filePath = path.join(TASKS_DIR, file);
    // Para evitar ler enquanto está sendo gravado, renomeia
    const processingPath = filePath + '.processing';
    try {
      fs.renameSync(filePath, processingPath);
      processTaskFile(processingPath);
    } catch (e) {
      // Arquivo pode estar travado
    }
  }
}, 5000);

console.log('[VideoWorker] Serviço de processamento de vídeos em background iniciado.');
