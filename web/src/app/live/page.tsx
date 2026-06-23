"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000');

function DynamicCaptions({ text }: { text: string }) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  
  const words = text.split(/\s+/).filter(w => w.length > 0);

  useEffect(() => {
    setCurrentWordIndex(0);
  }, [text]);

  useEffect(() => {
    // Tempo mais suave e legível - aumentado para leitura
    const durationPerWord = Math.min(Math.max(6000 / words.length, 450), 1200);
    
    if (currentWordIndex < words.length - 1) {
      const timer = setTimeout(() => {
        setCurrentWordIndex(prev => prev + 1);
      }, durationPerWord);
      return () => clearTimeout(timer);
    }
  }, [currentWordIndex, words.length]);

  return (
    <div className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-[inset_0_0_30px_rgba(255,255,255,0.1),0_15px_40px_rgba(0,0,0,0.3)] flex flex-wrap gap-x-4 gap-y-3 animate-glass-fade-in relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none"></div>
      
      {words.map((word, index) => {
        const isPast = index < currentWordIndex;
        const isCurrent = index === currentWordIndex;
        const isFuture = index > currentWordIndex;
        
        return (
          <span 
            key={index} 
            className={`text-2xl md:text-4xl font-semibold uppercase tracking-widest transition-all duration-500 relative z-10
              ${isPast ? 'text-white/80 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]' : ''}
              ${isCurrent ? 'scale-105 text-white drop-shadow-[0_0_25px_rgba(255,255,255,1)] -translate-y-1' : ''}
              ${isFuture ? 'text-white/30' : ''}
            `}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}

function LiveOverlay() {
  const [overlayState, setOverlayState] = useState<{ emotion: string | null, text: string | null, overlayType: string, imageUrl?: string | null, videoUrl?: string | null }>({ emotion: null, text: null, overlayType: 'cinematic_text', imageUrl: null, videoUrl: null });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    socket.on('show_overlay', (data) => {
      console.log('Recebido overlay:', data);
      setOverlayState({ emotion: data.emotion, text: data.text, overlayType: data.type || 'cinematic_text', imageUrl: data.imageUrl, videoUrl: data.videoUrl });
      setIsVisible(true);
      
      const duration = (data.type === 'contextual_premium' || data.type === 'b_roll') ? 15000 : 5500;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setIsVisible(false);
      }, duration);
    });

    return () => {
      socket.off('show_overlay');
      if (timer) clearTimeout(timer);
    };
  }, []);

  const { emotion, text, overlayType, imageUrl, videoUrl } = overlayState;

  if (!isVisible) {
    return <div className="w-screen h-screen bg-transparent transition-opacity duration-300 opacity-0" />;
  }

  return (
    <div className="w-screen h-screen overflow-hidden flex items-center justify-center bg-transparent pointer-events-none transition-opacity duration-300 opacity-100">
      
      {/* Background filters that user might have specified */}
      {overlayType === 'vignette' && (
        <div className="absolute inset-0 shadow-[inset_0_0_200px_rgba(0,0,0,0.8)] bg-black/30 animate-glass-fade-in z-0 pointer-events-none"></div>
      )}
      {overlayType === 'warm_glow' && (
        <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(255,150,0,0.3)] bg-orange-500/10 animate-glass-fade-in z-0 pointer-events-none"></div>
      )}
      {overlayType === 'liquid_glass' && (
        <div className="absolute inset-0 backdrop-blur-sm bg-white/5 shadow-[inset_0_0_100px_rgba(255,255,255,0.2)] animate-glass-fade-in z-0 pointer-events-none"></div>
      )}

      {/* Texto Cinematográfico (Legenda Dinâmica Estilo TikTok Hormozi) */}
      {overlayType === 'cinematic_text' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none z-50">
          <div className="w-[600px] flex flex-col items-start justify-start drop-shadow-2xl">
            <DynamicCaptions text={text || emotion || ''} />
          </div>
        </div>
      )}

      {/* Efeito Visual de Impacto (FX) */}
      {overlayType === 'fx' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none overflow-hidden z-40">
           <div className="absolute inset-0 bg-white/20 animate-ping opacity-0"></div>
           <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(255,255,255,0.4)] animate-pulse"></div>
           <div className="w-[600px] text-left">
             <h1 className="text-6xl md:text-8xl font-black text-white uppercase tracking-tighter opacity-100 scale-150 animate-spring-pop drop-shadow-[0_0_30px_rgba(255,255,255,1)] origin-left" style={{ WebkitTextStroke: '2px black' }}>
               💥 IMPACTO
             </h1>
           </div>
        </div>
      )}

      {/* Partículas Mágicas (Particle) */}
      {overlayType === 'particle' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none overflow-hidden z-40">
           <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-pink-500/20 via-transparent to-transparent animate-pulse"></div>
           <div className="w-[600px] text-left">
             <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 uppercase tracking-widest opacity-90 animate-bounce drop-shadow-[0_0_20px_rgba(236,72,153,0.8)]">
               ✨ MAGIA
             </h1>
           </div>
        </div>
      )}

      {/* Tensão / Micro Cliffhanger (Heartbeat) */}
      {overlayType === 'heartbeat' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none overflow-hidden z-40">
           <div className="absolute inset-0 shadow-[inset_0_0_300px_rgba(255,0,0,0.4)] bg-black/20 animate-pulse"></div>
           <div className="w-[600px] text-left">
             <h1 className="text-7xl md:text-9xl font-black text-red-600 uppercase tracking-tighter opacity-80 animate-ping drop-shadow-[0_0_40px_rgba(255,0,0,0.8)] origin-left" style={{ WebkitTextStroke: '3px black' }}>
               ⚠️ TENSÃO
             </h1>
           </div>
        </div>
      )}

      {/* Glitch Extremo (Para surtos/tensão extrema) */}
      {overlayType === 'glitch' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none overflow-hidden z-40">
           {/* Vignette Sombreado nas Bordas para não lavar o rosto do criador */}
           <div className="absolute inset-0 shadow-[inset_0_0_200px_rgba(255,0,85,0.7)] bg-black/50 animate-pulse z-0"></div>
           
           <div className="relative z-10 w-[600px] text-left">
              <h1 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter opacity-90 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                {text || 'ALERTA CRÍTICO'}
              </h1>
              {/* Fake Glitch Layers */}
              <h1 className="text-5xl md:text-7xl font-black text-red-500 uppercase tracking-tighter absolute top-0 left-[8px] opacity-80 animate-bounce drop-shadow-[0_0_20px_rgba(255,0,0,0.8)]">
                {text || 'ALERTA CRÍTICO'}
              </h1>
              <h1 className="text-5xl md:text-7xl font-black text-cyan-400 uppercase tracking-tighter absolute top-0 -left-[8px] opacity-80 animate-ping drop-shadow-[0_0_20px_rgba(0,255,255,0.8)]">
                {text || 'ALERTA CRÍTICO'}
              </h1>
           </div>
        </div>
      )}

      {/* Alerta Lateral (Para Micro-retenção) */}
      {overlayType === 'alert' && (
        <div className="absolute top-[370px] left-[150px] animate-slide-in-ease w-[600px]">
           <div className="bg-black/60 border border-[var(--color-energy-cyan)]/50 text-white p-5 rounded-2xl shadow-[inset_0_0_20px_rgba(0,240,255,0.2),0_0_25px_var(--color-energy-cyan)] flex flex-col gap-2 animate-glass-fade-in">
              <span className="text-2xl drop-shadow-[0_0_5px_var(--color-energy-cyan)]">⚠️ ALERTA</span>
              <span className="font-black uppercase tracking-widest text-3xl leading-tight" style={{ textShadow: '2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}>{text || 'ATENÇÃO'}</span>
           </div>
        </div>
      )}

      {/* Imagem B-Roll Pop (Cartão Flutuante no canto superior esquerdo da Safe Zone TikTok) */}
      {['image_pop', 'factual_asset'].includes(overlayType) && imageUrl && (
        <div className="absolute top-[370px] left-[150px] pointer-events-none perspective-[1000px] z-50 animate-slide-in-ease">
          <div className="max-w-[300px] flex items-center justify-center p-3 rounded-[1.5rem] bg-black/50 shadow-[inset_0_0_15px_rgba(255,255,255,0.1),0_20px_40px_-10px_rgba(0,0,0,0.9),0_0_20px_rgba(0,240,255,0.5)] border border-[var(--color-energy-cyan)]/60 origin-top-left rotate-[-2deg] transition-transform animate-glass-fade-in">
             <img src={imageUrl} alt="Image Overlay" className="rounded-xl shadow-inner object-cover max-h-[300px] w-auto animate-neon-pulse" />
             {/* Efeito de Reflexo no Vidro (Glass) substituído para evitar backdrop-filter e bugs visuais do OBS */}
             <div className="absolute inset-0 rounded-[1.5rem] bg-gradient-to-tr from-white/10 to-transparent pointer-events-none"></div>
          </div>
        </div>
      )}

      {/* B-Roll / Contextual Premium (Takeover Full Screen "Boom") */}
      {['contextual_premium', 'b_roll'].includes(overlayType) && (imageUrl || videoUrl) && (
        <div className="absolute inset-0 z-[100] bg-black animate-glass-fade-in flex flex-col pointer-events-none overflow-hidden">
          {/* Top Cinematic Bar */}
          <div className="w-full h-[15%] bg-black/90 backdrop-blur-md z-20 shadow-[0_20px_40px_rgba(0,0,0,0.9)] border-b border-white/5 flex items-center justify-center">
            {overlayType === 'contextual_premium' && (
              <h2 className="text-2xl md:text-4xl font-black uppercase tracking-widest text-[#ffd700] drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] opacity-90">
                MOMENTO DE OURO
              </h2>
            )}
          </div>
          
          {/* Image/Video Container with Ken Burns effect */}
          <div className="relative w-full h-[70%] z-10 overflow-hidden bg-black flex items-center justify-center">
            {videoUrl ? (
              <video 
                src={videoUrl}
                autoPlay
                muted
                loop
                className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-screen"
              />
            ) : (
              <img 
                src={imageUrl} 
                alt="B-Roll Overlay" 
                className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-screen" 
                style={{ animation: 'kenBurns 10s ease-out forwards' }}
              />
            )}
            {/* Soft vignette overlay */}
            <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(0,0,0,0.9)] z-10 pointer-events-none"></div>
            
            {/* The Text in the middle of the B-Roll */}
            <div className="absolute inset-0 flex items-center justify-center z-20 px-8">
              <h1 className="text-2xl md:text-4xl text-center font-bold uppercase tracking-widest text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.8)] max-w-[90%]" style={{ WebkitTextStroke: '1px black', textShadow: '2px 2px 0 #000, 0 5px 10px rgba(0,0,0,0.8)' }}>
                {text}
              </h1>
            </div>
            
            {/* Premium Gold Frame */}
            {overlayType === 'contextual_premium' && (
              <div className="absolute inset-0 border-y-4 border-[#ffd700]/40 shadow-[inset_0_0_40px_rgba(255,215,0,0.3)] z-30 pointer-events-none"></div>
            )}
          </div>

          {/* Bottom Cinematic Bar */}
          <div className="w-full h-[15%] bg-black/90 backdrop-blur-md z-20 shadow-[0_-20px_40px_rgba(0,0,0,0.9)] border-t border-white/5"></div>
        </div>
      )}

      {/* Premium Event (Victory / Gold) - O Zoneamento Sagrado */}
      {overlayType === 'victory' && (
        <div className="absolute inset-0 flex items-start justify-start pt-[370px] pl-[150px] pointer-events-none overflow-hidden z-50">
           <div className="absolute inset-0 bg-black/70 z-0"></div>
           <div className="relative z-10 flex flex-col items-start w-[600px] text-left">
              <div className="bg-gradient-to-b from-black/80 to-black/40 border-4 border-[#ffd700]/70 rounded-[3rem] px-10 py-6 shadow-[inset_0_0_50px_rgba(255,215,0,0.2),0_0_80px_var(--color-luxury-gold)] animate-neon-pulse text-left transform hover:scale-105 transition-transform duration-500 origin-left">
                 <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter bg-gradient-to-r from-[#ffd700] via-[#fff8dc] to-[#ffd700] bg-[length:200%_auto] bg-clip-text text-transparent animate-text-shimmer" style={{ filter: 'drop-shadow(0 10px 20px rgba(255,215,0,0.4))' }}>
                   {text || 'VITÓRIA'}
                 </h1>
              </div>
              <div className="mt-5 text-xl font-black text-[#ffd700] tracking-widest uppercase animate-pulse drop-shadow-[0_0_10px_var(--color-luxury-gold)]">
                 {/* Mensagem de alerta de prestígio removida a pedido do usuário */}
              </div>
           </div>
        </div>
      )}

    </div>
  );
}

export default function LiveScreen() {
  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        html, body {
          background-color: transparent !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }
        @keyframes kenBurns {
          0% { transform: scale(1); }
          100% { transform: scale(1.15); }
        }
      `}} />
      <Suspense fallback={<div className="w-screen h-screen bg-transparent" />}>
        <LiveOverlay />
      </Suspense>
    </>
  );
}
