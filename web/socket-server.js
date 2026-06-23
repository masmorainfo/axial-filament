const { Server } = require('socket.io');
const { WebcastPushConnection } = require('tiktok-live-connector');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const io = new Server(4000, {
  cors: {
    origin: '*',
  }
});

// Estado global de Telemetria
let tiktokConnection = null;
let currentViewers = 0;
let activeEvaluation = null;

async function updateScore(emotionTag, overlayType, delta) {
  try {
    // Procura ou cria o preset "fantasma" se não existir para salvar o score
    let preset = await prisma.preset.findFirst({
      where: { emotionTag, overlayType }
    });

    if (preset) {
      preset = await prisma.preset.update({
        where: { id: preset.id },
        data: { performanceScore: { increment: delta } }
      });
    } else {
      preset = await prisma.preset.create({
        data: {
          emotionTag,
          overlayType,
          performanceScore: 50 + delta // Valor base 50
        }
      });
    }

    console.log(`[Analytics] ${emotionTag} | Score Atualizado: ${delta > 0 ? '+' : ''}${delta} (Novo total: ${preset.performanceScore})`);
    
    // Avisa o front-end
    io.emit('analytics_update', {
      emotion: emotionTag,
      type: overlayType,
      delta: delta,
      newScore: preset.performanceScore
    });

  } catch (err) {
    console.error('[Analytics Error] Falha ao atualizar banco:', err);
  }
}

function startTikTokMonitor(username) {
  if (tiktokConnection) {
    tiktokConnection.disconnect();
  }

  console.log(`[TikTok] Conectando à live de @${username}...`);
  tiktokConnection = new WebcastPushConnection(username);

  tiktokConnection.connect().then(state => {
    console.log(`[TikTok] Conectado à sala ${state.roomId}`);
  }).catch(err => {
    console.error('[TikTok Error] Falha ao conectar:', err);
  });

  tiktokConnection.on('roomUser', data => {
    currentViewers = data.viewerCount;
  });

  tiktokConnection.on('like', data => {
    if (activeEvaluation) {
      activeEvaluation.likesCount += data.likeCount;
    }
  });

  tiktokConnection.on('chat', data => {
    if (activeEvaluation) {
      activeEvaluation.chatCount += 1;
    }
  });
}

io.on('connection', (socket) => {
  console.log(`[Socket] Cliente conectado: ${socket.id}`);

  // Front-end envia o usuário que deseja monitorar
  socket.on('set_tiktok_username', (username) => {
    startTikTokMonitor(username);
  });

  // O Orquestrador envia comandos de renderização
  socket.on('trigger_overlay', (data) => {
    console.log(`[Socket] Repassando overlay: ${data.type} -> ${data.emotion}`);
    
    // Repassa para a tela /live
    io.emit('show_overlay', data);

    // Inicia a Janela Analítica (15 segundos)
    if (data.emotion && currentViewers > 0) { // Só avalia se houver audiência base
      activeEvaluation = {
        emotion: data.emotion,
        overlayType: data.type || 'cinematic_text',
        startViewers: currentViewers,
        likesCount: 0,
        chatCount: 0
      };

      console.log(`[Analytics] Iniciando medição para: ${data.emotion}`);

      setTimeout(() => {
        if (!activeEvaluation) return;
        
        const viewerDelta = currentViewers - activeEvaluation.startViewers;
        let scoreDelta = 0;
        
        // Regras de ML (Simplificadas)
        if (viewerDelta > 0) scoreDelta += 2; // Reteve audiência
        if (viewerDelta < 0) scoreDelta -= 5; // Assustou audiência (Drop Risk)
        if (activeEvaluation.likesCount > 20) scoreDelta += 1; // Dopamina
        if (activeEvaluation.chatCount > 3) scoreDelta += 1; // Engajamento
        
        if (scoreDelta !== 0) {
          updateScore(activeEvaluation.emotion, activeEvaluation.overlayType, scoreDelta);
        } else {
           console.log(`[Analytics] Efeito ${activeEvaluation.emotion} teve resultado neutro.`);
        }
        
        activeEvaluation = null;
      }, 15000);
    }
  });

  // Repasse de eventos do Video Worker
  socket.on('video_ready', (data) => {
    console.log(`[Socket] Vídeo pronto (Momento de Ouro): ${data.taskId} -> ${data.index}`);
    io.emit('video_ready', data);
  });

  socket.on('video_status', (data) => {
    io.emit('video_status', data);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Cliente desconectado: ${socket.id}`);
  });
});

console.log('🚀 Servidor WebSocket VLAEG c/ Analytics rodando na porta 4000...');
