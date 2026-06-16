import re

with open(r"c:\Users\masmo\.gemini\antigravity\playground\axial-filament\web\src\app\page.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# Chunk 1
content = content.replace(
    "const [presets, setPresets] = useState<Record<string, string>>({});",
    "const [presets, setPresets] = useState<Record<string, any>>({});\n  const [dnaConfig, setDnaConfig] = useState({ name: 'Default', stylePreferences: { globalFont: 'Inter', globalColor: '#ec4899' }});"
)

# Chunk 2
chunk2_target = """          data.forEach(p => {
            loadedPresets[p.emotionTag] = p.overlayType;
          });
          setPresets(loadedPresets);
        }
      })
      .catch(console.error);

    // Load keys from localStorage"""

chunk2_replace = """          data.forEach(p => {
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

    // Load keys from localStorage"""

content = content.replace(chunk2_target, chunk2_replace)

# Chunk 3
chunk3_target = """  const saveKeys = () => {
    localStorage.setItem('vlaeg_keys', JSON.stringify(apiKeys));
    setShowSettings(false);
  };"""

chunk3_replace = """  const saveKeys = async () => {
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
  };"""

content = content.replace(chunk3_target, chunk3_replace)

# Chunk 4
chunk4_target = """        const timelineWithPresets = data.timeline.map((item: any) => ({
          ...item,
          suggested_overlay_type: presets[item.emotion_tag] || item.suggested_overlay_type,
          selected: true,
          renderStatus: 'idle',
          imageSourceMode: 'ai',
          customImageUrl: '',
          imagePrompt: item.text_snippet,
          isGeneratingImage: false,
          videoUrl: null
        }));
        setTimeline(timelineWithPresets);"""

chunk4_replace = """        const timelineWithPresets = data.timeline.map((item: any) => {
          const preset = presets[item.emotion_tag];
          return {
            ...item,
            suggested_overlay_type: preset?.overlayType || item.suggested_overlay_type,
            intensity: preset?.intensity || 5,
            fontFamily: preset?.fontFamily || dnaConfig.stylePreferences?.globalFont || 'Inter',
            colorPalette: preset?.colorPalette || dnaConfig.stylePreferences?.globalColor || '#ec4899',
            densityWeight: preset?.densityWeight || item.density_weight || 5,
            showAdvanced: false,
            selected: true,
            renderStatus: 'idle',
            imageSourceMode: 'ai',
            customImageUrl: '',
            imagePrompt: item.text_snippet,
            isGeneratingImage: false,
            videoUrl: null
          };
        });
        setTimeline(timelineWithPresets);"""

content = content.replace(chunk4_target, chunk4_replace)

# Chunk 5
chunk5_target = """  const handleSavePreset = async (emotionTag: string, overlayType: string) => {
    setIsSaving(true);
    try {
      await fetch('/api/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emotionTag, overlayType, intensity: 5 })
      });
      setPresets(prev => ({ ...prev, [emotionTag]: overlayType }));
      alert(`Preset salvo! "${emotionTag}" agora usará "${overlayType}".`);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar preset.');
    } finally {
      setIsSaving(false);
    }
  };"""

chunk5_replace = """  const handleSavePreset = async (index: number) => {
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
  };"""

content = content.replace(chunk5_target, chunk5_replace)

# Chunk 6
chunk6_target = """              </div>
            </div>

            <div className="flex justify-end gap-3">"""

chunk6_replace = """              </div>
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

            <div className="flex justify-end gap-3">"""

content = content.replace(chunk6_target, chunk6_replace)

# Chunk 7
chunk7_target = """                          <button 
                            onClick={() => handleSavePreset(item.emotion_tag, item.suggested_overlay_type)}
                            disabled={isSaving}
                            className="text-xs bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 px-3 py-2.5 rounded-md transition-all whitespace-nowrap"
                            title="Salvar como padrão para esta emoção"
                          >
                            💾 Pre-set
                          </button>
                        </div>

                        {/* Image Sub-panel */}"""

chunk7_replace = """                          <button onClick={() => updateItem(i, 'showAdvanced', !item.showAdvanced)} className="text-xs bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 px-3 py-2.5 rounded-md transition-all flex items-center justify-center" title="Configurações Avançadas">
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

                        {/* Image Sub-panel */}"""

content = content.replace(chunk7_target, chunk7_replace)

with open(r"c:\Users\masmo\.gemini\antigravity\playground\axial-filament\web\src\app\page.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("Modificações feitas com sucesso!")
