"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Play, SkipForward, Pause, Mic, MicOff, Server, AlertTriangle, CheckCircle } from 'lucide-react';
import { obsManager } from '../../lib/obsWebSocket';
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000');

interface TimelineChunk {
  start_time_estimate: number;
  text_snippet: string;
  emotion_tag: string;
  overlay_priority: string;
  suggested_overlay_type: string | null;
  videoUrl?: string | null;
  customImageUrl?: string | null;
  short_title?: string | null;
  phonetic_replacements?: { original: string; phonetic: string; }[];
}

const renderSnippetWithPhonetics = (text: string, replacements?: {original: string, phonetic: string}[]) => {
  if (!replacements || replacements.length === 0) return text;
  
  let parts: (string | JSX.Element)[] = [text];
  replacements.forEach(({original, phonetic}, index) => {
    if (!original) return;
    const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapeRegExp(original)})`, 'gi');
    
    parts = parts.flatMap((part, i) => {
      if (typeof part !== 'string') return [part];
      const split = part.split(regex);
      return split.map((s, j) => {
        if (s.toLowerCase() === original.toLowerCase()) {
          return (
            <ruby key={`${index}-${i}-${j}`} className="ruby-text mx-1">
              {s}<rt className="text-pink-400 font-bold text-[10px] md:text-[12px] tracking-widest bg-black/50 px-1 rounded-sm">{phonetic}</rt>
            </ruby>
          );
        }
        return s;
      });
    });
  });
  return parts;
};


export default function Orquestrador() {
  const [timeline, setTimeline] = useState<TimelineChunk[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [transcriptBuffer, setTranscriptBuffer] = useState("");
  const [serverUrl, setServerUrl] = useState("/api/trigger");
  const [outputMode, setOutputMode] = useState<'obs' | 'internal' | 'tikfinity'>('obs');
  const [obsUrl, setObsUrl] = useState('ws://127.0.0.1:4455');
  const [tikfinityWebhook, setTikfinityWebhook] = useState("http://localhost:21345/customAction");
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);
  const [tiktokUser, setTiktokUser] = useState("");
  const [analyticsLogs, setAnalyticsLogs] = useState<string[]>([]);

  // Conecta ao OBS WebSocket quando o modo for 'obs'
  useEffect(() => {
    if (outputMode === 'obs') {
      obsManager.connect(obsUrl);
    }
  }, [outputMode, obsUrl]);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);
  const accumulatedFinalRef = useRef("");
  const workerRef = useRef<Worker | null>(null);

  // Instancia o Web Worker
  useEffect(() => {
    workerRef.current = new Worker(new URL('../../lib/phoneticWorker.ts', import.meta.url));
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  // Carrega o manifesto do teleprompter (roteiro completo)
  useEffect(() => {
    fetch('/exports/teleprompter.json?t=' + Date.now(), { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data && data.timeline) {
          setTimeline(data.timeline);
        }
      })
      .catch(err => console.error("Falha ao carregar teleprompter:", err));
  }, []);

  // Inicializa a Web Speech API
  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'pt-BR';

      recognition.onresult = (event: any) => {
        let finalPart = "";
        let interimPart = "";
        
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalPart += event.results[i][0].transcript + " ";
          } else {
            interimPart += event.results[i][0].transcript;
          }
        }
        
        if (finalPart) {
          accumulatedFinalRef.current += finalPart;
        }

        const fullTextToMatch = accumulatedFinalRef.current + interimPart;
        setTranscriptBuffer(fullTextToMatch.toLowerCase());
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech Recognition Error:", event.error);
        if (event.error === 'not-allowed') setIsListening(false);
        if (event.error === 'network') {
          setTranscriptBuffer("Erro: O navegador bloqueou o reconhecimento de voz (Erro 'network'). Use Microsoft Edge.");
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        if (isListeningRef.current) {
          try {
            recognition.start();
          } catch (e) {
            console.error("Erro ao reiniciar recognition:", e);
          }
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []); // Remove isListening da dependência para não recriar a instância

  // Escuta os eventos de Analytics do Servidor
  useEffect(() => {
    socket.on('analytics_update', (data) => {
      const msg = `[IA] O efeito "${data.emotion}" ganhou ${data.delta > 0 ? '+'+data.delta : data.delta} de Score (Total: ${data.newScore})`;
      setAnalyticsLogs(prev => [msg, ...prev].slice(0, 5));
    });

    return () => {
      socket.off('analytics_update');
    };
  }, []);

  // Liga/Desliga microfone
  const toggleListening = () => {
    if (isListeningRef.current) {
      isListeningRef.current = false;
      setIsListening(false);
      recognitionRef.current?.stop();
    } else {
      isListeningRef.current = true;
      setIsListening(true);
      setTranscriptBuffer("");
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error("Erro ao iniciar recognition:", e);
      }
    }
  };

  const [hasTriggeredCurrent, setHasTriggeredCurrent] = useState(false);

  // Auto-scroll para o item ativo
  useEffect(() => {
    if (activeItemRef.current && scrollRef.current) {
      activeItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // Quando o índice muda, resetamos a flag de disparo para o novo bloco
    setHasTriggeredCurrent(false);
  }, [currentIndex]);

  // Lógica de Comparação Contínua (Fuzzy Matching no Teleprompter)
  useEffect(() => {
    if (!isListening || timeline.length === 0 || currentIndex >= timeline.length) return;

    const currentChunk = timeline[currentIndex];
    if (!currentChunk.text_snippet) return;

    const expectedWords = currentChunk.text_snippet
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter(w => w.length > 3);

    // Adicionar as variações fonéticas no array de palavras esperadas para o Fuzzy Matcher (Levenshtein)
    if (currentChunk.phonetic_replacements) {
      currentChunk.phonetic_replacements.forEach(rep => {
        const phoneticWords = rep.phonetic
          .toLowerCase()
          .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
          .split(/\s+/)
          .filter(w => w.length > 3);
        expectedWords.push(...phoneticWords);
      });
    }

    if (expectedWords.length === 0) {
      // Se for um bloco muito curto, só avança com poucas palavras, mas por segurança ignoramos
      return;
    }

    // Usar o Web Worker para cálculo de Levenshtein (evita travar a main thread)
    if (workerRef.current) {
      workerRef.current.postMessage({
        expectedWords,
        transcriptBuffer
      });

      workerRef.current.onmessage = (e) => {
        const { matchPercentage } = e.data;

        // 1. DISPARO DO VÍDEO / OBS (Gatilho Rápido)
        if (matchPercentage >= 0.4 && !hasTriggeredCurrent) {
          setHasTriggeredCurrent(true);
          console.log(`[GATILHO] Disparando overlay antecipadamente (${(matchPercentage*100).toFixed(0)}%)`);
          triggerOverlayCommand(currentChunk);
        }

        // 2. AVANÇO DO TELEPROMPTER (Gatilho Tardio)
        if (matchPercentage >= 0.90) {
          console.log(`[TEXTO] Avançando teleprompter (${(matchPercentage*100).toFixed(0)}%)`);
          advanceTeleprompter(currentChunk);
        }
      };
    }

  }, [transcriptBuffer, currentIndex, timeline, isListening, hasTriggeredCurrent]);

  const triggerOverlayCommand = async (chunk: TimelineChunk) => {
    setLastTriggered(chunk.emotion_tag);
    try {
      if (outputMode === 'obs') {
        const webOverlays = ['cinematic_text', 'glitch', 'particle', 'alert', 'image_pop', 'victory', 'heartbeat', 'vignette', 'warm_glow', 'b_roll', 'liquid_glass', 'factual_asset', 'contextual_premium', 'slow_zoom', 'fx'];
        const overlayType = chunk.suggested_overlay_type || 'cinematic_text';

        if (webOverlays.includes(overlayType)) {
          // Envia o evento via WebSocket de latência zero
          console.log(`[Socket] Disparando overlay animado: ${overlayType}`);
          socket.emit('trigger_overlay', {
            emotion: chunk.emotion_tag,
            type: overlayType,
            text: (overlayType === 'cinematic_text') ? chunk.text_snippet : (chunk.short_title || chunk.text_snippet),
            imageUrl: chunk.customImageUrl
          });
        } else {
          // Ativa a visibilidade da fonte (Source Clone, Filtros, etc) na cena atual
          console.log(`[OBS] Disparando visibilidade do Source Clone: ${chunk.emotion_tag}`);
          await obsManager.setSourceVisibility("CenaPrincipal", chunk.emotion_tag, true);
          
          // Desativa após 4 segundos (tempo padrão de overlay)
          setTimeout(() => {
            obsManager.setSourceVisibility("CenaPrincipal", chunk.emotion_tag, false);
          }, 4000);
        }
      } else if (outputMode === 'tikfinity') {
        // Envia para nossa API proxy que repassa para o TikFinity
        await fetch('/api/tikfinity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl: tikfinityWebhook,
            emotion: chunk.emotion_tag,
            videoUrl: chunk.videoUrl
          })
        });
      } else {
        // Modo Interno (Padrão)
        await fetch(serverUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: "play_overlay",
            video: chunk.videoUrl,
            emotion: chunk.emotion_tag
          })
        });
      }
    } catch (err) {
      console.error("Falha ao se comunicar com a Render Engine:", err);
    }
  };

  const advanceTeleprompter = async (chunk: TimelineChunk) => {
    setCurrentIndex(prev => prev + 1);
    accumulatedFinalRef.current = ""; // Reseta o histórico acumulado
    setTranscriptBuffer(""); // Limpa o buffer para a próxima frase
  };

  return (
    <div className="min-h-screen bg-black text-neutral-100 p-4 md:p-8 font-sans flex flex-col h-[100dvh] overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-black to-black">
      <div className="max-w-5xl mx-auto w-full flex flex-col h-full space-y-4 md:space-y-6">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-neutral-800 pb-4 flex-shrink-0 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
              TELEPROMPTER O.A.C.
            </h1>
            <p className="text-xs md:text-sm text-neutral-400 mt-1">Orquestrador Autônomo Contextual</p>
          </div>
          
          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2 bg-neutral-900 px-4 py-2 rounded-lg border border-neutral-800 hidden md:flex">
              <Server className="w-4 h-4 text-neutral-500" />
              <select 
                value={outputMode} 
                onChange={(e) => setOutputMode(e.target.value as any)}
                className="bg-transparent text-sm text-neutral-300 outline-none cursor-pointer border-r border-neutral-700 pr-2"
              >
                <option value="obs">OBS WebSocket</option>
                <option value="internal">Saída Interna</option>
                <option value="tikfinity">TikFinity Webhook</option>
              </select>
              {outputMode === 'obs' ? (
                <input 
                  type="text" 
                  value={obsUrl}
                  onChange={(e) => setObsUrl(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm w-40 text-neutral-300 ml-2"
                  placeholder="ws://127.0.0.1:4455"
                />
              ) : outputMode === 'internal' ? (
                <input 
                  type="text" 
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm w-32 text-neutral-300 ml-2"
                  placeholder="URL Interna"
                />
              ) : (
                <input 
                  type="text" 
                  value={tikfinityWebhook}
                  onChange={(e) => setTikfinityWebhook(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm w-48 text-neutral-300 ml-2"
                  placeholder="http://localhost:21345/..."
                />
              )}
            </div>

            <div className="flex items-center gap-2 bg-neutral-900 px-4 py-2 rounded-lg border border-neutral-800 hidden md:flex">
               <span className="text-xs text-neutral-500 font-bold">@</span>
               <input 
                  type="text" 
                  value={tiktokUser}
                  onChange={(e) => setTiktokUser(e.target.value)}
                  onBlur={() => {
                     if (tiktokUser) {
                        socket.emit('set_tiktok_username', tiktokUser);
                        setAnalyticsLogs(prev => [`[Conectando] Monitorando @${tiktokUser}...`, ...prev].slice(0,5));
                     }
                  }}
                  className="bg-transparent border-none outline-none text-sm w-32 text-neutral-300"
                  placeholder="Seu @ no TikTok"
               />
            </div>
            
            <button 
              onClick={toggleListening}
              className={`flex items-center justify-center flex-1 sm:flex-none gap-2 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold transition-all text-sm md:text-base ${isListening ? 'bg-red-500/10 text-red-500 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse' : 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400'}`}
            >
              <span className="flex items-center justify-center">
                {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </span>
              <span>
                {isListening ? 'ESCUTANDO...' : 'INICIAR ESCUTA'}
              </span>
            </button>
          </div>
        </div>

        {/* MAIN TELEPROMPTER VIEW */}
        <div className="flex-1 flex flex-col-reverse md:flex-row gap-4 md:gap-6 overflow-hidden">
          
          {/* COLUMN 1: TELEPROMPTER SCROLL */}
          <div 
            ref={scrollRef}
            className="flex-[2] bg-neutral-900/40 backdrop-blur-3xl border border-neutral-800/60 rounded-2xl md:rounded-3xl p-4 md:p-8 overflow-y-auto custom-scrollbar relative shadow-[inset_0_0_40px_rgba(0,0,0,0.8)]"
          >
            {timeline.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-neutral-500">
                <AlertTriangle className="w-12 h-12 mb-4 opacity-50" />
                <p>Nenhum roteiro encontrado.</p>
                <p className="text-sm">Vá na tela inicial e clique em &quot;Sincronizar Teleprompter&quot;.</p>
              </div>
            ) : (
              <div className="space-y-6 pb-64 pt-32">
                {timeline.map((chunk, index) => {
                  const isActive = index === currentIndex;
                  const isPast = index < currentIndex;
                  const hasVideo = !!chunk.videoUrl;

                  return (
                    <div 
                      key={index} 
                      ref={isActive ? activeItemRef : null}
                      onClick={() => setCurrentIndex(index)} // Permite pular clicando
                      className={`
                        p-4 md:p-6 rounded-2xl transition-all duration-500 cursor-pointer border border-transparent
                        ${isActive ? 'bg-gradient-to-r from-neutral-800 to-neutral-900 border-l-4 border-l-pink-500 border-t-white/5 shadow-[inset_0_0_20px_rgba(236,72,153,0.05),0_0_30px_rgba(236,72,153,0.1)] opacity-100 scale-100 md:scale-105' : ''}
                        ${isPast ? 'opacity-60 grayscale' : ''}
                        ${!isActive && !isPast ? 'opacity-60 hover:opacity-80 hover:bg-neutral-800/40 hover:shadow-[inset_0_0_15px_rgba(255,255,255,0.02)]' : ''}
                      `}
                    >
                      {/* Badge de Gatilho */}
                      {(hasVideo || chunk.suggested_overlay_type) && (
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded border ${isActive ? 'bg-pink-500/20 text-pink-400 border-pink-500/30 animate-pulse' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'}`}>
                            ⚡ GATILHO VISUAL: {chunk.emotion_tag}
                          </span>
                        </div>
                      )}

                      <p className={`
                        font-medium leading-loose transition-all
                        ${isActive ? 'text-xl md:text-2xl text-white' : 'text-lg md:text-xl text-neutral-400'}
                      `}>
                        {renderSnippetWithPhonetics(chunk.text_snippet, chunk.phonetic_replacements)}
                      </p>

                      {/* Botão de disparo manual */}
                      {isActive && (hasVideo || chunk.suggested_overlay_type) && (
                        <div className="mt-4 flex justify-end">
                          <button 
                            onClick={(e) => { e.stopPropagation(); triggerOverlayCommand(chunk); advanceTeleprompter(chunk); }}
                            className="bg-pink-600 hover:bg-pink-500 text-white text-xs px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-pink-500/20"
                          >
                            <Play className="w-4 h-4" /> DISPARO MANUAL
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* COLUMN 2: SIDEBAR METRICS */}
          <div className="flex-[1] flex flex-row md:flex-col gap-4 md:gap-6 w-full md:max-w-sm overflow-x-auto md:overflow-visible flex-shrink-0">
            
            {/* STT Buffer */}
            <div className="bg-neutral-900/60 backdrop-blur-xl border border-neutral-800/60 rounded-2xl p-4 md:p-6 shrink-0 flex flex-col min-w-[200px] shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <h2 className="text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2 md:mb-4">Reconhecimento de Voz</h2>
              <div className="h-32 md:h-48 bg-black/80 rounded-xl p-3 border border-neutral-800/50 font-mono text-xs md:text-sm text-neutral-400 overflow-y-auto relative shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]">
                {isListening ? (
                  <p className="break-words whitespace-pre-wrap">{transcriptBuffer || "Fale para rolar o teleprompter..."}</p>
                ) : (
                  <div className="flex items-center justify-center h-full text-neutral-600">
                    <MicOff className="w-6 h-6" />
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="bg-neutral-900/60 backdrop-blur-xl border border-neutral-800/60 rounded-2xl p-4 flex-1 flex flex-col min-w-[200px] shadow-[0_8px_30px_rgba(0,0,0,0.5)] overflow-y-auto">
              <h2 className="text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2">Painel de Controle</h2>
              
              <div className="space-y-3 flex-1">
                <div className="bg-black/60 p-4 rounded-xl border border-neutral-800/50 shadow-[inset_0_0_15px_rgba(0,0,0,0.8)]">
                  <span className="block text-xs text-neutral-500 mb-1">Progresso do Roteiro</span>
                  <div className="flex justify-between items-end">
                    <span className="text-2xl font-bold text-white">{Math.min(currentIndex + 1, timeline.length)}</span>
                    <span className="text-neutral-500">/ {timeline.length}</span>
                  </div>
                  <div className="h-1 bg-neutral-800 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
                      style={{ width: `${(Math.min(currentIndex + 1, timeline.length) / (timeline.length || 1)) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-neutral-800/50 shadow-[inset_0_0_15px_rgba(0,0,0,0.8)]">
                  <span className="block text-xs text-neutral-500 mb-1">Último Efeito Disparado</span>
                  <span className="font-mono text-sm text-pink-400 block truncate">
                    {lastTriggered ? lastTriggered : "Nenhum disparo ainda"}
                  </span>
                </div>

                <div className="bg-black/60 p-4 rounded-xl border border-neutral-800/50 shadow-[inset_0_0_15px_rgba(0,0,0,0.8)] flex-1 min-h-[100px] overflow-hidden flex flex-col">
                  <span className="block text-xs text-neutral-500 mb-2">Logs de Retenção (IA)</span>
                  <div className="flex-1 overflow-y-auto space-y-1">
                    {analyticsLogs.length === 0 ? (
                      <span className="text-xs text-neutral-600">Aguardando dados... (Insira seu @)</span>
                    ) : (
                      analyticsLogs.map((log, i) => (
                        <div key={i} className={`text-xs ${log.includes('+') ? 'text-emerald-400' : log.includes('-') ? 'text-red-400' : 'text-neutral-400'}`}>
                          {log}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800 mt-auto flex flex-col gap-2">
                <button 
                  onClick={async () => {
                    const requiredTags = Array.from(new Set(timeline.map(c => c.emotion_tag).filter(Boolean)));
                    await obsManager.ensureClonesExist("CenaPrincipal", "Navegador_camera", requiredTags as string[]);
                    alert("Sincronização enviada para o OBS! Os clones que faltavam foram criados.");
                  }}
                  className="w-full bg-purple-600/50 hover:bg-purple-500/50 text-purple-200 border border-purple-500/30 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <span>Sincronizar OBS (Criar Clones)</span>
                </button>
                <button 
                  onClick={() => {
                    setCurrentIndex(0);
                    setTranscriptBuffer("");
                  }}
                  className="w-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 py-3 rounded-xl text-sm font-bold transition-colors"
                >
                  Reiniciar Teleprompter
                </button>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
