"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Play, SkipForward, Pause, Mic, MicOff, Server, AlertTriangle, CheckCircle } from 'lucide-react';

interface TimelineChunk {
  start_time_estimate: number;
  text_snippet: string;
  emotion_tag: string;
  overlay_priority: string;
  suggested_overlay_type: string | null;
  videoUrl?: string | null;
}

function normalizePhonetics(text: string): string {
  let normalized = text.toLowerCase();
  
  // Substituições comuns inglês/português
  normalized = normalized.replace(/sh/g, "x");
  normalized = normalized.replace(/ch/g, "x");
  normalized = normalized.replace(/oo/g, "u");
  normalized = normalized.replace(/ee/g, "i");
  normalized = normalized.replace(/ph/g, "f");
  normalized = normalized.replace(/y/g, "i");
  
  // Consoantes
  normalized = normalized.replace(/z/g, "s");
  normalized = normalized.replace(/ss/g, "s");
  normalized = normalized.replace(/ç/g, "s");
  normalized = normalized.replace(/c(?=[e|i])/g, "s");
  normalized = normalized.replace(/k/g, "c");
  
  // Acentos
  normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  return normalized;
}

function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));

  for (let i = 0; i <= a.length; i += 1) {
    matrix[0][i] = i;
  }
  for (let j = 0; j <= b.length; j += 1) {
    matrix[j][0] = j;
  }

  for (let j = 1; j <= b.length; j += 1) {
    for (let i = 1; i <= a.length; i += 1) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[b.length][a.length];
}

export default function Orquestrador() {
  const [timeline, setTimeline] = useState<TimelineChunk[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [transcriptBuffer, setTranscriptBuffer] = useState("");
  const [serverUrl, setServerUrl] = useState("http://localhost:3000/api/trigger");
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);
  const accumulatedFinalRef = useRef("");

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

    if (expectedWords.length === 0) {
      // Se for um bloco muito curto, só avança com poucas palavras, mas por segurança ignoramos
      return;
    }

    let matches = 0;

    // Divide o transcriptBuffer em palavras para o Levenshtein
    const transcriptWords = transcriptBuffer
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter(w => w.length > 0);

    expectedWords.forEach(expectedWord => {
      // 1. Tenta Match Exato Rápido
      if (transcriptBuffer.includes(expectedWord)) {
        matches++;
        return;
      }

      // 2. Tenta Match Híbrido (Levenshtein + Fonética)
      const normExpected = normalizePhonetics(expectedWord);
      
      // Define a tolerância de erros com base no tamanho da palavra
      const maxDistance = expectedWord.length <= 4 ? 1 : Math.floor(expectedWord.length * 0.35);
      
      let bestMatchDistance = Infinity;

      for (const tWord of transcriptWords) {
        const normTWord = normalizePhonetics(tWord);
        const dist = levenshteinDistance(normExpected, normTWord);
        if (dist < bestMatchDistance) {
          bestMatchDistance = dist;
        }
        if (bestMatchDistance === 0) break; // achou match perfeito foneticamente
      }

      if (bestMatchDistance <= maxDistance) {
        matches++;
      }
    });

    const matchPercentage = matches / expectedWords.length;

    // 1. DISPARO DO VÍDEO (Gatilho Rápido)
    // Dispara o vídeo antecipadamente (aos 40% da leitura) para dar tempo da animação entrar enquanto ele ainda fala
    if (matchPercentage >= 0.4 && !hasTriggeredCurrent) {
      setHasTriggeredCurrent(true);
      if (currentChunk.videoUrl) {
        console.log(`[VÍDEO] Disparando overlay antecipadamente (${(matchPercentage*100).toFixed(0)}%)`);
        triggerOverlayCommand(currentChunk);
      }
    }

    // 2. AVANÇO DO TELEPROMPTER (Gatilho Tardio)
    // Só muda o foco visual para o próximo bloco quando o usuário ler boa parte (70%)
    if (matchPercentage >= 0.70) {
      console.log(`[TEXTO] Avançando teleprompter (${(matchPercentage*100).toFixed(0)}%)`);
      advanceTeleprompter(currentChunk);
    }

  }, [transcriptBuffer, currentIndex, timeline, isListening, hasTriggeredCurrent]);

  const triggerOverlayCommand = async (chunk: TimelineChunk) => {
    setLastTriggered(chunk.emotion_tag);
    try {
      await fetch(serverUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: "play_overlay",
          video: chunk.videoUrl,
          emotion: chunk.emotion_tag
        })
      });
    } catch (err) {
      console.error("Falha ao se comunicar com o Servidor de Overlay:", err);
    }
  };

  const advanceTeleprompter = async (chunk: TimelineChunk) => {
    setCurrentIndex(prev => prev + 1);
    accumulatedFinalRef.current = ""; // Reseta o histórico acumulado
    setTranscriptBuffer(""); // Limpa o buffer para a próxima frase
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-4 md:p-8 font-sans flex flex-col h-[100dvh] overflow-hidden">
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
            <div className="flex items-center gap-2 bg-neutral-900 px-4 py-2 rounded-lg border border-neutral-800 hidden sm:flex">
              <Server className="w-4 h-4 text-neutral-500" />
              <input 
                type="text" 
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                className="bg-transparent border-none outline-none text-sm w-48 text-neutral-300"
                placeholder="URL da Tela de Live"
              />
            </div>
            
            <button 
              onClick={toggleListening}
              className={`flex items-center justify-center flex-1 sm:flex-none gap-2 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold transition-all text-sm md:text-base ${isListening ? 'bg-red-500/10 text-red-500 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse' : 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400'}`}
            >
              {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              {isListening ? 'ESCUTANDO...' : 'INICIAR ESCUTA'}
            </button>
          </div>
        </div>

        {/* MAIN TELEPROMPTER VIEW */}
        <div className="flex-1 flex flex-col-reverse md:flex-row gap-4 md:gap-6 overflow-hidden">
          
          {/* COLUMN 1: TELEPROMPTER SCROLL */}
          <div 
            ref={scrollRef}
            className="flex-[2] bg-neutral-900/50 border border-neutral-800 rounded-2xl md:rounded-3xl p-4 md:p-8 overflow-y-auto custom-scrollbar relative shadow-inner"
          >
            {timeline.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-neutral-500">
                <AlertTriangle className="w-12 h-12 mb-4 opacity-50" />
                <p>Nenhum roteiro encontrado.</p>
                <p className="text-sm">Vá na tela inicial e clique em "Sincronizar Teleprompter".</p>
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
                        p-4 md:p-6 rounded-2xl transition-all duration-500 cursor-pointer
                        ${isActive ? 'bg-neutral-800 border-l-4 border-l-pink-500 shadow-[0_0_30px_rgba(236,72,153,0.1)] opacity-100 scale-100 md:scale-105' : ''}
                        ${isPast ? 'opacity-30 grayscale' : ''}
                        ${!isActive && !isPast ? 'opacity-60 hover:opacity-80 hover:bg-neutral-800/50' : ''}
                      `}
                    >
                      {/* Badge de Gatilho */}
                      {hasVideo && (
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded border ${isActive ? 'bg-pink-500/20 text-pink-400 border-pink-500/30 animate-pulse' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'}`}>
                            ⚡ GATILHO VISUAL: {chunk.emotion_tag}
                          </span>
                        </div>
                      )}

                      <p className={`
                        font-medium leading-relaxed transition-all
                        ${isActive ? 'text-xl md:text-2xl text-white' : 'text-lg md:text-xl text-neutral-400'}
                      `}>
                        {chunk.text_snippet}
                      </p>

                      {/* Botão de disparo manual (só aparece se tiver vídeo e estiver ativo) */}
                      {isActive && hasVideo && (
                        <div className="mt-4 flex justify-end">
                          <button 
                            onClick={(e) => { e.stopPropagation(); advanceTeleprompter(chunk); }}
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
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 md:p-6 flex-1 md:flex-none flex flex-col min-w-[200px]">
              <h2 className="text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2 md:mb-4">Reconhecimento de Voz</h2>
              <div className="flex-1 md:h-32 bg-neutral-950 rounded-xl p-3 border border-neutral-800 font-mono text-xs md:text-sm text-neutral-400 overflow-y-auto relative">
                {isListening ? (
                  <p>{transcriptBuffer || "Fale para rolar o teleprompter..."}</p>
                ) : (
                  <div className="flex items-center justify-center h-full text-neutral-600">
                    <MicOff className="w-6 h-6" />
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 md:p-6 flex-1 flex flex-col min-w-[200px]">
              <h2 className="text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2 md:mb-4">Painel de Controle</h2>
              
              <div className="space-y-4 flex-1">
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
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

                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                  <span className="block text-xs text-neutral-500 mb-1">Último Efeito Disparado</span>
                  <span className="font-mono text-sm text-pink-400 block truncate">
                    {lastTriggered ? lastTriggered : "Nenhum disparo ainda"}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800 mt-auto">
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
