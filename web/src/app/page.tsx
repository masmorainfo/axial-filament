'use client';
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
export default function Studio() {
  const [scriptText, setScriptText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [presets, setPresets] = useState<Record<string, any>>({});
  const [dnaConfig, setDnaConfig] = useState({ name: 'Default', stylePreferences: { globalFont: 'Inter', globalColor: '#ec4899' }});
  const [isSaving, setIsSaving] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeys, setApiKeys] = useState({ unsplash: '', huggingface: '', siliconflow: '', falkey: '' });
  const [expandedImage, setExpandedImage] = useState<{url: string, index: number} | null>(null);
  const [renderProgress, setRenderProgress] = useState<{current: number, total: number} | null>(null);

  // Load presets on mount
  useEffect(() => {
    fetch('/api/presets')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const loadedPresets: Record<string, string> = {};
          data.forEach(p => {
            loadedPresets[p.emotionTag] = p;
          });
          setPresets(loadedPresets);
        }
      })
      .catch(console.error);
      
    fetch('/api/dna')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          const latestDna = data[0];
          setDnaConfig({
            name: latestDna.name,
            stylePreferences: latestDna.stylePreferences ? JSON.parse(latestDna.stylePreferences) : { globalFont: 'Inter', globalColor: '#ec4899' }
          });
        }
      })
      .catch(console.error);

    // Load keys from localStorage
    const savedKeys = localStorage.getItem('vlaeg_keys');
    if (savedKeys) {
      setApiKeys(JSON.parse(savedKeys));
    }

    // Load drafts
    const savedScript = localStorage.getItem('vlaeg_draft_script');
    if (savedScript) setScriptText(savedScript);

    const savedTimeline = localStorage.getItem('vlaeg_draft_timeline');
    if (savedTimeline) {
      try {
        setTimeline(JSON.parse(savedTimeline));
      } catch (e) {}
    }

    // Connect to WebSocket for background video updates
    const socket = io('http://localhost:4000');
    socket.on('video_status', (data: any) => {
      if (data.status === 'error') {
        alert(`O "Momento de Ouro" não pôde ser gerado (Erro: ${data.error}). Ele será modificado automaticamente para um elemento alternativo (Texto Cinematográfico).`);
      }
      setTimeline(prev => {
        const next = [...prev];
        if (next[data.index]) {
          next[data.index].renderStatus = data.status === 'generating' ? 'rendering' : data.status;
          if (data.status === 'generating') {
             next[data.index].isGeneratingImage = true;
          } else if (data.status === 'error') {
             next[data.index].isGeneratingImage = false;
             next[data.index].suggested_overlay_type = 'cinematic_text';
             next[data.index].imageSourceMode = 'ai';
          }
        }
        return next;
      });
    });

    socket.on('video_ready', (data: any) => {
      setTimeline(prev => {
        const next = [...prev];
        if (next[data.index]) {
          next[data.index].videoUrl = data.videoUrl;
          next[data.index].customImageUrl = data.videoUrl;
          next[data.index].imageSourceMode = 'manual';
          next[data.index].renderStatus = 'success';
          next[data.index].isGeneratingImage = false;
        }
        return next;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Auto-save scriptText
  useEffect(() => {
    if (scriptText) {
      localStorage.setItem('vlaeg_draft_script', scriptText);
    } else {
      localStorage.removeItem('vlaeg_draft_script');
    }
  }, [scriptText]);

  // Auto-save timeline
  useEffect(() => {
    if (timeline.length > 0) {
      localStorage.setItem('vlaeg_draft_timeline', JSON.stringify(timeline));
    } else {
      localStorage.removeItem('vlaeg_draft_timeline');
    }
  }, [timeline]);

  const saveKeys = async () => {
    localStorage.setItem('vlaeg_keys', JSON.stringify(apiKeys));
    try {
      await fetch('/api/dna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dnaConfig.name,
          stylePreferences: dnaConfig.stylePreferences
        })
      });
    } catch (e) {
      console.error('Failed to save DNA config', e);
    }
    setShowSettings(false);
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script_text: scriptText })
      });
      const data = await res.json();
      
      if (data.error) {
        alert(`Erro na IA: ${data.error}\nDetalhes: ${data.details || 'Verifique o limite de uso (429)'}`);
        return;
      }
      
      if (data.timeline) {
        const timelineWithPresets = data.timeline.map((item: any) => {
          const preset = presets[item.emotion_tag];
          return {
            ...item,
            suggested_overlay_type: (preset && preset.overlayType !== undefined) ? preset.overlayType : (item.suggested_overlay_type || 'cinematic_text'),
            intensity: preset?.intensity || 5,
            fontFamily: preset?.fontFamily || dnaConfig.stylePreferences?.globalFont || 'Inter',
            colorPalette: preset?.colorPalette || dnaConfig.stylePreferences?.globalColor || '#ec4899',
            densityWeight: preset?.densityWeight || item.density_weight || 5,
            showAdvanced: false,
            selected: true,
            renderStatus: 'idle',
            imageSourceMode: (item.suggested_overlay_type === 'factual_asset' || item.suggested_overlay_type === 'contextual_premium') ? 'factual' : 'ai',
            customImageUrl: '',
            imagePrompt: item.imagePrompt,
            isGeneratingImage: false,
            videoUrl: null
          };
        });
        setTimeline(timelineWithPresets);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSavePreset = async (index: number) => {
    setIsSaving(true);
    const item = timeline[index];
    try {
      const payload = {
        emotionTag: item.emotion_tag,
        overlayType: item.suggested_overlay_type,
        intensity: item.intensity,
        fontFamily: item.fontFamily,
        colorPalette: item.colorPalette,
        densityWeight: item.densityWeight
      };
      await fetch('/api/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      setPresets(prev => ({ ...prev, [item.emotion_tag]: payload }));
      alert(`Preset salvo! "${item.emotion_tag}" usará estas configurações padrão.`);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar preset.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateItem = (index: number, key: string, value: any) => {
    setTimeline(prev => {
      const next = [...prev];
      next[index][key] = value;
      return next;
    });
  };

  const handleGenerateImage = async (index: number) => {
    updateItem(index, 'isGeneratingImage', true);
    try {
      const res = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: timeline[index].imagePrompt,
          hfToken: apiKeys.huggingface,
          unsplashKey: apiKeys.unsplash,
          siliconflowKey: apiKeys.siliconflow,
          falKey: apiKeys.falkey,
          mode: timeline[index].imageSourceMode
        })
      });
      const data = await res.json();
      
      if (data.success) {
        updateItem(index, 'customImageUrl', data.imageUrl);
      } else {
        alert(`Não encontramos uma imagem automática para "${timeline[index].imagePrompt}".\n\nPor favor, selecione a aba MANUAL e cole o link da imagem desejada.`);
        updateItem(index, 'imageSourceMode', 'manual');
      }
    } catch (e) {
      console.error(e);
      alert('Erro catastrófico ao buscar imagem.');
    } finally {
      updateItem(index, 'isGeneratingImage', false);
    }
  };

  const handleRender = async () => {
    const itemsToRender = timeline
      .map((t, index) => ({ t, index }))
      .filter(({ t }) => t.selected && t.renderStatus !== 'rendering' && t.suggested_overlay_type === 'contextual_premium');
      
    if (itemsToRender.length === 0) {
      alert("Nenhum 'Momento de Ouro' (Premium Contextual) selecionado para exportar!");
      return;
    }

    setTimeline(prev => {
      const next = [...prev];
      itemsToRender.forEach(({ index }) => { next[index].renderStatus = 'rendering'; });
      return next;
    });

    setRenderProgress({ current: 0, total: itemsToRender.length });

    let completed = 0;
    // Usar um for...of garante que as renderizações ocorram em fila (uma após a outra)
    // Isso evita travar o computador abrindo vários Chromium e Webpacks ao mesmo tempo
    for (const { t, index } of itemsToRender) {
      try {
        const res = await fetch('/api/render', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timeline: [t] })
        });
        const data = await res.json();
        
        setTimeline(prev => {
          const next = [...prev];
          next[index].renderStatus = data.success ? 'success' : 'error';
          if (data.videoUrl) next[index].videoUrl = data.videoUrl;
          return next;
        });

        if (data.success && data.videoUrl) {
          handleAutoDownload(data.videoUrl, `vlaeg_overlay_${index + 1}.webm`, index);
        }
      } catch (e) {
        console.error(e);
        updateItem(index, 'renderStatus', 'error');
      }
      
      completed++;
      setRenderProgress({ current: completed, total: itemsToRender.length });
    }
    
    setTimeout(() => {
      setRenderProgress(null);
    }, 2000);
  };

  const handleSyncTeleprompter = async () => {
    try {
      const res = await fetch('/api/teleprompter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeline })
      });
      const data = await res.json();
      if (data.success) {
        // Redireciona silenciosamente e elegantemente para o orquestrador
        window.location.href = '/orquestrador';
      } else {
        alert("❌ Erro ao sincronizar: " + data.error);
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao tentar sincronizar o teleprompter.");
    }
  };

  const handleAutoDownload = async (url: string, filename: string, index: number) => {
    updateItem(index, 'isDownloading', true);
    updateItem(index, 'downloadProgress', 0);
    
    // Simula a barra de progresso salvando na pasta local (já está em public/exports)
    try {
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(resolve => setTimeout(resolve, 50));
        updateItem(index, 'downloadProgress', i);
      }
      
      setTimeout(() => {
        updateItem(index, 'isDownloading', false);
        updateItem(index, 'savedLocally', true);
      }, 500);
    } catch (e) {
      updateItem(index, 'isDownloading', false);
      updateItem(index, 'saveError', true);
    }
  };

  const handleOpenFolder = async () => {
    try {
      await fetch('/api/open-folder', { method: 'POST' });
    } catch (e) {
      console.error("Falha ao abrir pasta", e);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 lg:p-8 font-sans selection:bg-pink-500/30 overflow-x-hidden">
      
      {/* Background Ambient Glow */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden flex justify-center items-center opacity-30">
        <div className="absolute w-[800px] h-[800px] bg-purple-900/20 rounded-full blur-[120px] -top-64 -left-64 mix-blend-screen"></div>
        <div className="absolute w-[600px] h-[600px] bg-pink-900/20 rounded-full blur-[100px] bottom-0 right-0 mix-blend-screen"></div>
      </div>

      <header className="relative z-10 mb-8 flex justify-between items-end border-b border-white/10 pb-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent drop-shadow-sm">
            Diretor Visual VLAEG
          </h1>
          <p className="text-neutral-400 mt-2 text-sm max-w-xl">
            Cockpit de Orquestração. Cole seu roteiro e a IA criará uma partitura visual com gatilhos de sobreposição otimizados para retenção no TikTok.
          </p>
        </div>
        <button 
          onClick={() => setShowSettings(true)}
          className="bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 rounded-xl text-sm transition-all flex items-center gap-2 text-neutral-300 hover:text-white"
        >
          <span>⚙️ Configurações</span>
        </button>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-500"></div>
            <h2 className="text-2xl font-bold mb-4">Chaves de API</h2>
            <p className="text-neutral-400 text-sm mb-6">Para máxima excelência, insira suas chaves gratuitas para acesso a bancos de imagem de alta qualidade.</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Unsplash Access Key</label>
                <input 
                  type="password" 
                  value={apiKeys.unsplash}
                  onChange={e => setApiKeys(prev => ({...prev, unsplash: e.target.value}))}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-all"
                  placeholder="ex: xyz123..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">HuggingFace Token</label>
                <input 
                  type="password" 
                  value={apiKeys.huggingface}
                  onChange={e => setApiKeys(prev => ({...prev, huggingface: e.target.value}))}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-all"
                  placeholder="ex: hf_..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Together.ai API Key (Imagens)</label>
                <input 
                  type="password" 
                  value={apiKeys.siliconflow || ''}
                  onChange={e => setApiKeys(prev => ({...prev, siliconflow: e.target.value}))}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  placeholder="ex: a1b2c3..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Fal.ai API Key (Anti-Copyright / Vídeo)</label>
                <input 
                  type="password" 
                  value={apiKeys.falkey || ''}
                  onChange={e => setApiKeys(prev => ({...prev, falkey: e.target.value}))}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  placeholder="ex: fal_key_..."
                />
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-white/10 mb-8">
              <h3 className="text-lg font-bold mb-2">DNA do Criador</h3>
              <p className="text-neutral-400 text-xs mb-4">Defina seu estilo visual global para novos projetos.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Nome do Estilo</label>
                  <input 
                    type="text" 
                    value={dnaConfig.name}
                    onChange={e => setDnaConfig(prev => ({...prev, name: e.target.value}))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-pink-500 transition-all text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Fonte Padrão</label>
                    <select 
                      value={dnaConfig.stylePreferences.globalFont}
                      onChange={e => setDnaConfig(prev => ({...prev, stylePreferences: {...prev.stylePreferences, globalFont: e.target.value}}))}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-pink-500 transition-all text-sm appearance-none cursor-pointer"
                    >
                      <option value="Inter">Inter</option>
                      <option value="Outfit">Outfit</option>
                      <option value="Cinzel">Cinzel</option>
                      <option value="Bebas Neue">Bebas Neue</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Cor Padrão</label>
                    <input 
                      type="color" 
                      value={dnaConfig.stylePreferences.globalColor}
                      onChange={e => setDnaConfig(prev => ({...prev, stylePreferences: {...prev.stylePreferences, globalColor: e.target.value}}))}
                      className="w-full h-[46px] bg-black/50 border border-white/10 rounded-lg px-1 py-1 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={() => setShowSettings(false)} className="px-5 py-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition-colors">Cancelar</button>
              <button onClick={saveKeys} className="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-semibold transition-colors shadow-[0_0_15px_rgba(219,39,119,0.5)]">Salvar Chaves</button>
            </div>
          </div>
        </div>
      )}

      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-160px)] min-h-0">
        
        {/* COLUNA 1: ROTEIRO */}
        <section className="lg:col-span-3 flex flex-col gap-4 h-full min-h-0">
          <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl flex flex-col h-full relative group min-h-0">
            <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent rounded-2xl pointer-events-none"></div>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              Roteiro Original
            </h2>
            <textarea 
              className="w-full flex-1 bg-black/40 border border-white/5 rounded-xl p-4 text-neutral-300 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all resize-none text-sm leading-relaxed custom-scrollbar"
              placeholder="Cole seu texto aqui para iniciar a magia..."
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
            />
            <div className="flex gap-2 mt-4">
              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing || !scriptText}
                className="flex-1 bg-white text-black hover:bg-neutral-200 disabled:opacity-50 font-bold py-3 px-4 rounded-xl transition-all flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)]"
              >
                {isAnalyzing ? (
                  <span className="animate-pulse flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin"></div>
                    Extraindo Gatilhos...
                  </span>
                ) : '🪄 Analisar Roteiro'}
              </button>
              
              <button
                onClick={() => setScriptText("Você sabia que o renomado escritor Haruki Murakami começou sua carreira administrando um clube de jazz? É verdade!\n\nA atmosfera de suas obras lembra muito a imprevisibilidade de um solo de saxofone.\n\nAlguns críticos comparam sua estética ao cinema de Quentin Tarantino ou à intensidade de Friedrich Nietzsche.\n\nÉ uma verdadeira obra de vanguarda que captura o zeitgeist contemporâneo, quase como uma pintura de Vincent van Gogh ganhando vida.\n\nE por falar em gênios modernos, dizem que até o visionário Elon Musk tem alguns dos livros dele na mesa de cabeceira!\n\nSe você ainda não leu nada desse mestre japonês, não sabe o que está perdendo!")}
                className="bg-purple-500/20 hover:bg-purple-500/40 text-purple-300 border border-purple-500/30 px-4 py-3 rounded-xl transition-all font-bold text-sm flex items-center justify-center whitespace-nowrap"
                title="Carregar Roteiro de Teste (Cobre todos os Efeitos)"
              >
                🧪 Carregar Teste
              </button>
              <button
                onClick={() => {
                  if(confirm('Tem certeza? Isso apagará o roteiro e as partituras geradas.')) {
                    setScriptText('');
                    setTimeline([]);
                  }
                }}
                className="bg-red-500/20 hover:bg-red-500/40 text-red-300 border border-red-500/30 px-4 py-3 rounded-xl transition-all font-bold text-sm flex items-center justify-center whitespace-nowrap"
                title="Limpar Rascunho"
              >
                🗑️ Limpar
              </button>
            </div>
          </div>
        </section>

        {/* COLUNA 2: TIMELINE */}
        <section className="lg:col-span-6 flex flex-col gap-4 h-full min-h-0">
          <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl flex flex-col h-full relative min-h-0">
            <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent rounded-2xl pointer-events-none"></div>
            
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.8)]"></span>
                Partitura Visual (Overlays)
              </h2>
              {timeline.length > 0 && (
                <div className="flex gap-2">
                  <button onClick={() => setTimeline(timeline.map(t => ({...t, selected: true})))} className="text-[10px] uppercase tracking-wider font-bold bg-white/5 hover:bg-white/10 text-neutral-300 px-3 py-1.5 rounded-lg border border-white/5 transition-colors">Todos</button>
                  <button onClick={() => setTimeline(timeline.map(t => ({...t, selected: false})))} className="text-[10px] uppercase tracking-wider font-bold bg-white/5 hover:bg-white/10 text-neutral-300 px-3 py-1.5 rounded-lg border border-white/5 transition-colors">Nenhum</button>
                </div>
              )}
            </div>

            {/* NEW HEATMAP COMPONENT */}
            {timeline.length > 0 && (
              <div className="mb-4 bg-black/40 border border-white/10 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex justify-between items-center text-xs text-neutral-400 font-bold uppercase tracking-widest">
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"></path></svg>
                    Onda de Retenção
                  </span>
                  <span className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded">
                    Média: {Math.round(timeline.reduce((acc, t) => acc + (t.retention_score || 0), 0) / timeline.length)}%
                  </span>
                </div>
                
                {/* Gráfico Híbrido (Barras + Gradient) */}
                <div className="h-16 flex items-end gap-[2px] w-full relative group/chart">
                  {timeline.map((item, i) => {
                     const height = item.retention_score ? `${item.retention_score}%` : '10%';
                     
                     // Cor baseada em retenção/tensão (Quente = Alta, Frio = Baixa)
                     let color = 'bg-neutral-600';
                     if (item.retention_score >= 80) color = 'bg-gradient-to-t from-orange-500 to-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]';
                     else if (item.retention_score >= 60) color = 'bg-gradient-to-t from-pink-500 to-rose-500';
                     else if (item.retention_score >= 40) color = 'bg-gradient-to-t from-purple-500 to-indigo-500';
                     else color = 'bg-gradient-to-t from-blue-500 to-cyan-500 opacity-60';

                     return (
                       <div 
                         key={i} 
                         className={`flex-1 rounded-t-sm transition-all hover:brightness-150 group/bar relative ${color}`}
                         style={{ height }}
                       >
                         {/* Tooltip */}
                         <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover/bar:opacity-100 bg-black/90 border border-white/20 text-white text-[10px] py-1 px-2 rounded pointer-events-none whitespace-nowrap z-50">
                           {item.emotion_tag} | Ret: {item.retention_score}%
                         </div>
                       </div>
                     )
                  })}
                </div>

                {/* Density Warning */}
                {(() => {
                  const highDensityBlocks = timeline.filter(t => t.density_weight >= 7).length;
                  if (highDensityBlocks > timeline.length * 0.4 && timeline.length > 3) {
                    return (
                      <div className="text-[10px] text-orange-400 flex items-center gap-1.5 bg-orange-500/10 p-2 rounded-lg border border-orange-500/20 mt-1">
                        <span className="animate-pulse text-sm">⚠️</span> 
                        <span><strong className="font-bold">Alerta de Poluição Visual:</strong> {highDensityBlocks} blocos seguidos de alta densidade. Considere usar "Silêncio Visual" (none) em algumas áreas para dar respiro.</span>
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 min-h-0">
              {timeline.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-neutral-500 italic text-sm">
                  <div className="w-12 h-12 mb-4 opacity-20">
                    <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/></svg>
                  </div>
                  Os recortes emocionais aparecerão aqui.
                </div>
              ) : (
                timeline.map((item, i) => {
                  const isPremium = item.suggested_overlay_type === 'contextual_premium';
                  return (
                  <div key={i} className={`flex gap-4 p-4 border rounded-xl transition-all backdrop-blur-sm ${isPremium ? 'bg-gradient-to-br from-yellow-900/20 to-black/40 border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.1)]' : 'bg-black/20'} ${item.selected && !isPremium ? 'border-pink-500/40 shadow-[0_0_15px_rgba(236,72,153,0.1)]' : (!isPremium ? 'border-white/5 hover:border-white/10' : '')}`}>
                    
                    {/* Checkbox */}
                    <div className="flex pt-3">
                      <div 
                        onClick={() => updateItem(i, 'selected', !item.selected)}
                        className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer transition-all border ${item.selected ? 'bg-pink-500 border-pink-500 text-white' : 'bg-black/50 border-white/20'}`}
                      >
                        {item.selected && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                      </div>
                    </div>

                    {/* Timer Tag */}
                    <div className="flex flex-col items-center pt-2">
                      <div className="bg-gradient-to-br from-neutral-800 to-neutral-900 border border-white/10 rounded-lg p-2 min-w-[64px] text-center shadow-inner">
                        <span className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-1">Time</span>
                        <span className="block text-lg font-mono font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-400">{item.start_time_estimate}s</span>
                      </div>
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 pt-1">
                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest rounded-md border ${item.overlay_priority === 'critical' ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse' : 'bg-purple-500/10 text-purple-300 border-purple-500/20'}`}>
                          {item.emotion_tag}
                        </span>
                        
                        {item.retention_score && (
                          <span className="text-[10px] font-mono text-emerald-400">RET: {item.retention_score}%</span>
                        )}
                        {item.drop_risk && (
                          <span className="text-[10px] font-mono text-red-400">DROP RISK: {item.drop_risk}%</span>
                        )}

                        <div className="h-1 flex-1 bg-black/50 rounded-full overflow-hidden flex min-w-[50px]">
                          <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500" style={{ width: `${item.density_weight * 10}%` }}></div>
                        </div>
                        <span className="text-[10px] text-neutral-500 font-mono">D:{item.density_weight}/10</span>
                      </div>
                      
                      <p className="text-neutral-200 text-sm italic mb-4 border-l-2 border-white/10 pl-3">"{item.text_snippet}"</p>
                      
                      {item.editorial_justification && (
                        <div className="mb-4 bg-yellow-500/10 border border-yellow-500/20 rounded-md p-2.5 flex items-start gap-2">
                          <span className="text-yellow-500 text-lg">✨</span>
                          <div>
                            <span className="block text-[10px] text-yellow-500/80 uppercase tracking-widest font-bold mb-0.5">Visão do Diretor (Premium)</span>
                            <p className="text-yellow-200/90 text-xs">{item.editorial_justification}</p>
                          </div>
                        </div>
                      )}
                      
                      {/* Configuration Controls */}
                      <div className="bg-white/[0.02] border border-white/5 rounded-lg p-3 space-y-3">
                        <div className="flex gap-2 items-center">
                          <select 
                            className="flex-1 bg-black/40 text-xs text-neutral-200 rounded-md p-2.5 border border-white/10 outline-none focus:border-pink-500/50 transition-colors cursor-pointer appearance-none"
                            value={item.suggested_overlay_type || 'none'}
                            onChange={(e) => updateItem(i, 'suggested_overlay_type', e.target.value === 'none' ? null : e.target.value)}
                          >
                            <option value="none">Silêncio Visual (Nenhum)</option>
                            <option value="cinematic_text">Texto Cinematográfico</option>
                            <option value="particle">Partículas Mágicas</option>
                            <option value="fx">Efeito Visual de Impacto</option>
                            <option value="glitch">Glitch / Tensão Extrema</option>
                            <option value="heartbeat">Tensão / Micro Cliffhanger</option>
                            <option value="image_pop">Imagem B-Roll (Pop)</option>
                            <option value="alert">Alerta (Dados/Atenção)</option>
                            <option value="victory">Vitória (Prestígio Premium)</option>
                            <option value="slow_zoom">Reflexão (Zoom Lento)</option>
                            <option value="vignette">Pausa Dramática (Vinheta)</option>
                            <option value="warm_glow">Acolhimento (Brilho Quente)</option>
                            <option value="b_roll">Narrativa (B-Roll Doc)</option>
                            <option value="liquid_glass">Efeito Vidro Líquido</option>
                            <option value="factual_asset">Ativo Real (Factual)</option>
                            <option value="contextual_premium">Premium Contextual (Momento de Ouro)</option>
                          </select>
                          <button onClick={() => updateItem(i, 'showAdvanced', !item.showAdvanced)} className="text-xs bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 px-3 py-2.5 rounded-md transition-all flex items-center justify-center" title="Configurações Avançadas">
                            ⚙️
                          </button>
                          <button 
                            onClick={() => handleSavePreset(i)}
                            disabled={isSaving}
                            className="text-xs bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 px-3 py-2.5 rounded-md transition-all whitespace-nowrap"
                            title="Salvar como padrão para esta emoção"
                          >
                            💾 Pre-set
                          </button>
                        </div>
                        
                        {item.showAdvanced && (
                          <div className="pt-3 mt-3 border-t border-white/5 grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-1">Intensidade (1-10)</label>
                              <input type="range" min="1" max="10" value={item.intensity} onChange={(e) => updateItem(i, 'intensity', parseInt(e.target.value))} className="w-full accent-pink-500" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-1">Densidade (1-10)</label>
                              <input type="range" min="1" max="10" value={item.densityWeight} onChange={(e) => updateItem(i, 'densityWeight', parseInt(e.target.value))} className="w-full accent-purple-500" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-1">Fonte</label>
                              <select value={item.fontFamily} onChange={(e) => updateItem(i, 'fontFamily', e.target.value)} className="w-full bg-black/40 text-xs text-neutral-200 rounded-md p-1.5 border border-white/10 outline-none focus:border-pink-500/50 cursor-pointer">
                                <option value="Inter">Inter</option>
                                <option value="Outfit">Outfit</option>
                                <option value="Cinzel">Cinzel</option>
                                <option value="Bebas Neue">Bebas Neue</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-1">Cor Primária</label>
                              <div className="flex gap-2">
                                <input type="color" value={item.colorPalette} onChange={(e) => updateItem(i, 'colorPalette', e.target.value)} className="w-8 h-8 rounded border border-white/10 bg-transparent p-0 cursor-pointer" />
                                <input type="text" value={item.colorPalette} onChange={(e) => updateItem(i, 'colorPalette', e.target.value)} className="flex-1 bg-black/40 text-xs text-neutral-200 rounded-md p-1.5 border border-white/10 outline-none focus:border-pink-500/50" />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Image Sub-panel */}
                        {(item.suggested_overlay_type === 'image_pop' || item.suggested_overlay_type === 'factual_asset' || item.suggested_overlay_type === 'contextual_premium') && (
                          <div className="pt-3 mt-3 border-t border-white/5 space-y-3">
                            <div className="flex bg-black/40 p-1 rounded-md mb-2">
                              {((item.suggested_overlay_type === 'factual_asset' || item.suggested_overlay_type === 'contextual_premium') ? ['factual', 'manual'] : ['ai', 'unsplash', 'manual']).map(mode => (
                                <button 
                                  key={mode}
                                  onClick={() => updateItem(i, 'imageSourceMode', mode)} 
                                  className={`px-3 py-1 text-[10px] uppercase font-bold rounded transition-all ${item.imageSourceMode === mode ? 'bg-white/10 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}
                                >
                                  {mode}
                                </button>
                              ))}
                            </div>
                            
                            {(item.imageSourceMode === 'ai' || item.imageSourceMode === 'unsplash' || item.imageSourceMode === 'factual') && (
                              <div className="flex gap-2">
                                <input 
                                  type="text" 
                                  value={item.imagePrompt || ''} 
                                  onChange={(e) => updateItem(i, 'imagePrompt', e.target.value)}
                                  className="flex-1 bg-black/40 border border-white/10 rounded-md px-3 text-xs text-white outline-none focus:border-pink-500/50" 
                                  placeholder={item.imageSourceMode === 'factual' ? "Nome da Entidade (ex: Zack Magiezi)..." : "Keyword ou Prompt Fotorealista..."}
                                />
                                <button onClick={() => handleGenerateImage(i)} disabled={item.isGeneratingImage} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 text-white text-xs px-4 py-2 rounded-md font-bold disabled:opacity-50 flex items-center gap-1 shadow-md whitespace-nowrap">
                                  {item.isGeneratingImage ? <div className="w-3 h-3 rounded-full border-2 border-white/50 border-t-transparent animate-spin"></div> : (item.imageSourceMode === 'factual' ? '🎭' : (item.imageSourceMode === 'unsplash' ? '🔍' : '✨'))}
                                  {item.imageSourceMode === 'factual' ? 'Buscar Real' : (item.imageSourceMode === 'unsplash' ? 'Buscar' : 'Gerar')}
                                </button>
                              </div>
                            )}
                            
                            {item.imageSourceMode === 'manual' && (
                               <input 
                                  type="text" 
                                  value={item.customImageUrl || ''} 
                                  onChange={(e) => updateItem(i, 'customImageUrl', e.target.value)}
                                  className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-2 text-xs text-white outline-none focus:border-pink-500/50" 
                                  placeholder="https://..."
                                />
                            )}

                            {item.customImageUrl && (
                              <div className="mt-3 flex items-center gap-3 bg-white/5 px-3 py-2 rounded-md border border-emerald-500/20 hover:bg-white/10 transition-colors">
                                <img 
                                  src={item.customImageUrl} 
                                  alt="Preview" 
                                  className="w-10 h-10 object-cover rounded border border-white/20 cursor-pointer hover:scale-105 transition-transform" 
                                  onClick={() => setExpandedImage({url: item.customImageUrl, index: i})}
                                  title="Clique para expandir"
                                />
                                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider flex-1 cursor-pointer" onClick={() => setExpandedImage({url: item.customImageUrl, index: i})}>
                                  ✓ Asset Visual Carregado (Clique para Ver)
                                </span>
                                <button onClick={() => updateItem(i, 'customImageUrl', '')} className="text-red-400 hover:text-red-300 bg-red-500/10 px-2 py-1 rounded text-[10px] font-bold">
                                  Descartar
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Status / Play Controls */}
                      <div className="mt-3 flex items-center justify-between h-6">
                        <div className="flex items-center gap-2">
                          {item.renderStatus === 'rendering' && (
                            <>
                              <div className="w-3 h-3 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin"></div>
                              <span className="text-emerald-400 text-xs font-semibold">Cozinhando WebM...</span>
                            </>
                          )}
                          {item.renderStatus === 'success' && <span className="text-emerald-400 text-xs font-bold flex items-center gap-1"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg> Renderizado</span>}
                          {item.renderStatus === 'error' && <span className="text-red-400 text-xs font-bold">✗ Falha</span>}
                        </div>
                        
                        {item.videoUrl && (
                          <div className="flex flex-col gap-2 items-end">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => setPlayingVideo(item.videoUrl)}
                                className="text-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full font-bold transition-all flex items-center gap-1"
                              >
                                ▶ Pré-visualizar
                              </button>
                              {item.suggested_overlay_type === 'contextual_premium' && (
                                <a 
                                  href={`http://localhost:3001/MainTimeline?props=${encodeURIComponent(JSON.stringify({ timeline: [{ ...item, start_time_estimate: 0, customImageUrl: item.customImageUrl?.startsWith('/') ? `http://localhost:3000${item.customImageUrl}` : item.customImageUrl }] }))}`}
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-xs bg-indigo-600/30 hover:bg-indigo-500/50 text-indigo-200 border border-indigo-500/50 px-3 py-1 rounded-full font-bold transition-all flex items-center gap-1 shadow-[0_0_10px_rgba(99,102,241,0.2)]"
                                >
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path></svg>
                                  Editar (Remotion)
                                </a>
                              )}
                            </div>
                            
                            {item.isDownloading && (
                              <div className="flex items-center gap-2 w-full max-w-[200px]">
                                <span className="text-[10px] text-purple-400 font-bold">Salvando...</span>
                                <div className="h-1.5 flex-1 bg-black/50 rounded-full overflow-hidden">
                                  <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-100" style={{ width: `${item.downloadProgress || 0}%` }}></div>
                                </div>
                                <span className="text-[10px] text-neutral-400">{item.downloadProgress || 0}%</span>
                              </div>
                            )}

                            {item.savedLocally && !item.isDownloading && (
                              <button 
                                onClick={handleOpenFolder}
                                className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded border border-emerald-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                ✓ Abrir
                              </button>
                            )}

                            {item.saveError && !item.isDownloading && (
                              <div className="text-[10px] text-red-400 font-bold bg-red-500/10 px-3 py-1.5 rounded border border-red-500/20 flex items-center gap-1">
                                ✗ Não salvo
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 flex gap-3">
              <button 
                onClick={handleRender}
                disabled={timeline.length === 0 || renderProgress !== null}
                className="flex-[2] bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] uppercase tracking-widest text-[10px] sm:text-xs flex justify-center items-center gap-2"
              >
                {renderProgress ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/50 border-t-transparent animate-spin"></div>
                    Renderizando ({Math.round((renderProgress.current / renderProgress.total) * 100)}%)
                  </>
                ) : (
                  'Exportar Premium (WebM)'
                )}
              </button>
              
              <button 
                onClick={handleSyncTeleprompter}
                disabled={timeline.length === 0}
                className="flex-[1.5] bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)] uppercase tracking-widest text-[10px] sm:text-xs flex justify-center items-center gap-2"
              >
                📲 Sincronizar Teleprompter
              </button>
            </div>
          </div>
        </section>

        {/* COLUNA 3: TIKTOK LIVE PREVIEW */}
        <section className="lg:col-span-3 flex flex-col items-center justify-start relative h-full min-h-0 pt-0">
          <div className="mb-4 text-center w-full flex flex-col items-center">
             <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest flex items-center justify-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                Simulador de Tela Real
             </h2>
             <p className="text-[10px] text-neutral-500 mt-1 mb-3">Vídeo Real + Margens do TikTok Live</p>
             

          </div>
          
          <div className="relative flex justify-center items-start w-full" style={{ height: '700px' }}>
            <div className="relative bg-black rounded-[4rem] border-[16px] border-[#1a1a1a] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden flex-shrink-0 group origin-top"
                 style={{ width: '1080px', height: '1920px', transform: 'scale(0.35)' }}>
              {/* Câmera Frontal Fake */}
              <div className="absolute top-0 inset-x-0 h-[80px] flex justify-center z-50 pointer-events-none">
                <div className="w-[360px] h-[70px] bg-[#1a1a1a] rounded-b-[2.5rem]"></div>
              </div>

              {/* Fundo Realista (simulador_de_tela.mp4) */}
              <div className="absolute inset-0 bg-black z-0" />
              <video 
                src="/simulador_de_tela.mp4" 
                autoPlay 
                loop 
                muted 
                playsInline
                className="absolute inset-0 w-full h-full object-cover z-0 opacity-90"
              />
              
              {/* Sombreamento Superior e Inferior para legibilidade do UI Fake */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 z-10 pointer-events-none"></div>

              {/* UI Fake TikTok Realista (Escalado ~3.85x) */}
              <div className="absolute inset-0 z-20 pointer-events-none p-[45px] flex flex-col justify-between">
                 
                 {/* Top UI */}
                 <div className="flex justify-between items-start mt-[50px] w-full">
                    <div className="flex flex-col gap-[20px] w-full">
                      <div className="flex justify-between w-full">
                        <div className="bg-black/40 backdrop-blur-md rounded-full py-[12px] pl-[12px] pr-[35px] flex items-center gap-[24px] border border-white/10">
                          <div className="w-[100px] h-[100px] rounded-full bg-gradient-to-tr from-pink-500 to-purple-500 p-[4px]">
                             <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                               <img src="https://ui-avatars.com/api/?name=VLAEG&background=random" alt="Avatar" className="w-full h-full object-cover" />
                             </div>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[34px] font-bold text-white leading-tight">Diretor VLAEG</span>
                            <div className="flex items-center gap-[12px] mt-[4px]">
                               <span className="w-[18px] h-[18px] rounded-full bg-emerald-500 animate-pulse"></span>
                               <span className="text-[30px] text-white/80 leading-tight">Live</span>
                            </div>
                          </div>
                          <div className="ml-[16px] bg-pink-500 hover:bg-pink-600 text-white text-[30px] font-bold px-[30px] py-[10px] rounded-full cursor-pointer pointer-events-auto">
                            Seguir
                          </div>
                        </div>
                        
                        {/* Top Right Icons */}
                        <div className="flex items-center gap-[24px]">
                          <div className="bg-black/40 backdrop-blur-md rounded-full px-[30px] py-[15px] flex items-center justify-center text-[38px] text-white border border-white/10 font-mono">
                             👁 12.4K
                          </div>
                          <div className="w-[100px] h-[100px] rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-[38px] text-white border border-white/10">✕</div>
                        </div>
                      </div>
                      {/* Exploring banner */}
                      <div className="bg-orange-500/80 backdrop-blur-sm rounded-[12px] px-[24px] py-[8px] text-[30px] text-white font-bold w-max ml-[16px] flex items-center gap-[12px]">
                         ⭐ Ouro e Diamantes
                      </div>
                    </div>
                 </div>

                 {/* Bottom UI */}
                 <div className="flex items-end justify-between w-full mb-[20px]">
                    {/* Left: Chat */}
                    <div className="flex flex-col gap-[20px] w-[70%]">
                      {/* Chat Messages */}
                      <div className="flex flex-col gap-[12px] max-h-[460px] overflow-hidden" style={{ maskImage: 'linear-gradient(to top, black 50%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to top, black 50%, transparent 100%)' }}>
                        <div className="text-[38px] leading-tight"><span className="text-pink-300 font-bold mr-[12px]">MariaSilva:</span><span className="text-white drop-shadow-md">Nossa que vídeo incrível! 🔥</span></div>
                        <div className="text-[38px] leading-tight"><span className="text-cyan-300 font-bold mr-[12px]">Joao_gamer:</span><span className="text-white drop-shadow-md">Faz mais desses pfv</span></div>
                        <div className="text-[38px] leading-tight"><span className="text-emerald-300 font-bold mr-[12px]">AnaBeatriz:</span><span className="text-white drop-shadow-md">Como vc fez esse efeito??</span></div>
                        <div className="text-[38px] leading-tight"><span className="text-purple-300 font-bold mr-[12px]">Carlos123:</span><span className="text-white drop-shadow-md">Muito top a edição 👏</span></div>
                      </div>
                      {/* Add Comment Input */}
                      <div className="mt-[12px] flex items-center gap-[24px] w-full pointer-events-auto">
                        <div className="flex-1 bg-black/40 border border-white/20 backdrop-blur-md rounded-full px-[35px] py-[20px] flex items-center gap-[24px]">
                           <span className="text-white/50 text-[38px]">Adicione um comentário...</span>
                        </div>
                        <div className="w-[100px] h-[100px] rounded-full bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center flex-shrink-0 text-[38px] shadow-lg">
                          🎁
                        </div>
                      </div>
                    </div>

                    {/* Right Side Icons */}
                    <div className="flex flex-col gap-[45px] items-center pb-[100px]">
                      {/* Profile & Follow */}
                      <div className="relative mb-[30px] pointer-events-auto">
                        <div className="w-[150px] h-[150px] rounded-full border-[6px] border-white overflow-hidden bg-zinc-800 shadow-lg">
                          <img src="https://ui-avatars.com/api/?name=VLAEG&background=random" alt="Avatar" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute -bottom-[20px] left-1/2 -translate-x-1/2 w-[60px] h-[60px] bg-pink-500 rounded-full flex items-center justify-center border-[4px] border-white">
                          <span className="text-white text-[45px] leading-none font-bold">+</span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-center gap-[8px] group/icon cursor-pointer pointer-events-auto">
                        <svg className="w-[120px] h-[120px] text-white drop-shadow-lg group-hover/icon:text-pink-500 transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                        <span className="text-white text-[34px] font-bold drop-shadow-md">32.4K</span>
                      </div>

                      <div className="flex flex-col items-center gap-[8px] group/icon cursor-pointer pointer-events-auto">
                        <svg className="w-[120px] h-[120px] text-white drop-shadow-lg group-hover/icon:text-white/80 transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>
                        <span className="text-white text-[34px] font-bold drop-shadow-md">1.2K</span>
                      </div>

                      <div className="flex flex-col items-center gap-[8px] group/icon cursor-pointer pointer-events-auto">
                        <svg className="w-[120px] h-[120px] text-white drop-shadow-lg group-hover/icon:text-yellow-400 transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>
                        <span className="text-white text-[34px] font-bold drop-shadow-md">842</span>
                      </div>

                      <div className="flex flex-col items-center gap-[8px] group/icon cursor-pointer pointer-events-auto">
                        <div className="w-[120px] h-[120px] rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border-[4px] border-white/20 hover:bg-black/60 transition-colors">
                          <svg className="w-[75px] h-[75px] text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
                        </div>
                        <span className="text-white text-[34px] font-bold drop-shadow-md">Share</span>
                      </div>
                    </div>
                 </div>
              </div>

              {/* Video Player (Overlay em Ação) - Fica ACIMA do background z-0, e ABAIXO dos elementos z-20 do fake UI */}
              {playingVideo ? (
                <video 
                  key={playingVideo}
                  src={playingVideo} 
                  autoPlay 
                  loop 
                  className="absolute inset-0 w-full h-full object-cover z-[15] pointer-events-none"
                  style={{ mixBlendMode: 'normal' }} // webm tem alpha nativo
                />
              ) : (
                <div className="absolute inset-0 z-[15] flex items-center justify-center pointer-events-none">
                  <span className="text-white/40 text-[40px] font-bold tracking-widest text-center px-[60px] bg-black/40 py-[30px] rounded-[16px] border-[4px] border-white/10 backdrop-blur-sm">
                    REALIZE O RENDER PARA VER AQUI
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

      </main>

      {/* Lightbox Modal */}
      {expandedImage && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="relative max-w-4xl max-h-[80vh] flex items-center justify-center">
            <img src={expandedImage.url} alt="Expanded Preview" className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl border border-white/10" />
            
            <button 
              onClick={() => setExpandedImage(null)}
              className="absolute -top-4 -right-4 w-8 h-8 bg-black border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-neutral-800 hover:scale-110 transition-all z-10"
            >
              ✕
            </button>
          </div>
          
          <div className="mt-6 flex gap-4">
            <button 
              onClick={() => setExpandedImage(null)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-xl shadow-[0_0_20px_rgba(5,150,105,0.4)] transition-all flex items-center gap-2"
            >
              ✓ Manter Ativo Modificado
            </button>
            <button 
              onClick={() => {
                updateItem(expandedImage.index, 'customImageUrl', '');
                setExpandedImage(null);
              }}
              className="bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 font-bold py-3 px-8 rounded-xl transition-all"
            >
              ✗ Descartar (Tentar outro)
            </button>
          </div>
          <p className="text-neutral-500 text-xs mt-4">Nota: Esta imagem foi modificada pelo módulo Anti-Copyright (Flop, Crop, Color Grade) da VLAEG.</p>
        </div>
      )}

      {/* Global Styles for Custom Scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}} />
    </div>
  );
}
