import OBSWebSocket from 'obs-websocket-js';

class OBSManager {
  private obs: OBSWebSocket;
  public isConnected: boolean = false;
  private commandQueue: Array<() => Promise<void>> = [];
  private isProcessingQueue = false;
  private reconnectAttempts = 0;
  private lastUrl = 'ws://127.0.0.1:4455';
  private lastPassword?: string;

  constructor() {
    this.obs = new OBSWebSocket();
    
    this.obs.on('ConnectionClosed', () => {
      this.isConnected = false;
      console.log('🔌 Conexão com OBS WebSocket fechada. Tentando reconectar...');
      this.attemptReconnect();
    });
  }

  private attemptReconnect() {
    if (this.reconnectAttempts > 10) {
      console.error('❌ Falha definitiva ao reconectar ao OBS após várias tentativas.');
      return;
    }
    const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
    setTimeout(() => {
      this.reconnectAttempts++;
      this.connect(this.lastUrl, this.lastPassword);
    }, delay);
  }

  async connect(url: string = 'ws://127.0.0.1:4455', password?: string) {
    if (this.isConnected) return;
    this.lastUrl = url;
    this.lastPassword = password;
    
    try {
      await this.obs.connect(url, password, {
        rpcVersion: 1
      });
      this.isConnected = true;
      this.reconnectAttempts = 0;
      console.log('✅ Conectado ao OBS WebSocket');
      this.processQueue();
    } catch (error) {
      console.error('❌ Falha ao conectar ao OBS WebSocket:', error);
      this.attemptReconnect();
    }
  }

  private async processQueue() {
    if (this.isProcessingQueue || !this.isConnected) return;
    this.isProcessingQueue = true;
    while (this.commandQueue.length > 0) {
      const task = this.commandQueue.shift();
      if (task) {
        try {
          await task();
        } catch (e) {
          console.error('Task na fila falhou:', e);
        }
      }
    }
    this.isProcessingQueue = false;
  }

  private enqueue(task: () => Promise<void>) {
    this.commandQueue.push(task);
    this.processQueue();
  }

  /**
   * Dispara uma mudança de cena no OBS.
   */
  async triggerScene(sceneName: string) {
    this.enqueue(async () => {
      await this.obs.call('SetCurrentProgramScene', { sceneName });
      console.log(`🎬 Cena alterada para: ${sceneName}`);
    });
  }

  async setSourceVisibility(sceneName: string, sourceName: string, visible: boolean) {
    this.enqueue(async () => {
      try {
        // 1. Obter o ID do item na cena
        const { sceneItemId } = await this.obs.call('GetSceneItemId', { sceneName, sourceName });
        // 2. Definir se está habilitado (visível) ou não
        await this.obs.call('SetSceneItemEnabled', { 
          sceneName, 
          sceneItemId, 
          sceneItemEnabled: visible 
        });
        console.log(`👁️ Visibilidade de ${sourceName} em ${sceneName} definida para ${visible}`);
      } catch (e) {
        console.warn(`⚠️ Fonte '${sourceName}' não encontrada na cena '${sceneName}'. Adicione uma fonte com este exato nome no OBS para que o efeito funcione.`);
      }
    });
  }

  /**
   * Atualiza as configurações de uma Browser Source (ex: muda a URL dinamicamente).
   */
  async updateBrowserSource(sourceName: string, newUrl: string) {
    this.enqueue(async () => {
      await this.obs.call('SetInputSettings', {
        inputName: sourceName,
        inputSettings: {
          url: newUrl
        }
      });
      console.log(`🌐 URL da Browser Source ${sourceName} atualizada para ${newUrl}`);
    });
  }

  /**
   * Garante que os Source Clones necessários existam no OBS.
   * Cria automaticamente os que faltam referenciando uma fonte base.
   */
  async ensureClonesExist(sceneName: string, sourceToClone: string, requiredClones: string[]) {
    this.enqueue(async () => {
      try {
        const { inputs } = await this.obs.call('GetInputList');
        const existingInputs = new Set(inputs.map(i => i.inputName));
        
        for (const cloneName of requiredClones) {
          if (!existingInputs.has(cloneName)) {
            console.log(`🛠️ Criando Source Clone: ${cloneName}...`);
            await this.obs.call('CreateInput', {
              sceneName: sceneName,
              inputName: cloneName,
              inputKind: 'source-clone',
              inputSettings: {
                clone: sourceToClone
              }
            });
            
            // Depois de criar, vamos esconder para não aparecer do nada
            const { sceneItemId } = await this.obs.call('GetSceneItemId', { sceneName, sourceName: cloneName });
            await this.obs.call('SetSceneItemEnabled', {
              sceneName,
              sceneItemId,
              sceneItemEnabled: false
            });
            console.log(`✅ Clone ${cloneName} criado e ocultado com sucesso.`);
          }
        }
      } catch (e) {
        console.error('❌ Erro ao tentar criar os clones no OBS:', e);
      }
    });
  }
}

export const obsManager = new OBSManager();
