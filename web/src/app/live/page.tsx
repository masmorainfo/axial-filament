"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000');

function DynamicCaptions({ text }: { text: string }) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  
  const words = text.split(/\s+/).filter(w => w.length > 0);

  useEffect(() => {
    // Aumenta ligeiramente o tempo por palavra para dar fluidez
    const durationPerWord = Math.min(Math.max(3800 / words.length, 250), 600);
    
    if (currentWordIndex < words.length - 1) {
      const timer = setTimeout(() => {
        setCurrentWordIndex(prev => prev + 1);
      }, durationPerWord);
      return () => clearTimeout(timer);
    }
  }, [currentWordIndex, words.length]);

  return (
    <>
      <style>{`
        @keyframes wordPop {
          0% { transform: scale(0.5) translateY(20px); opacity: 0; }
          60% { transform: scale(1.1) rotate(-2deg) translateY(-5px); opacity: 1; }
          100% { transform: scale(1) rotate(0deg) translateY(0); opacity: 1; }
        }
        .animate-word-pop {
          animation: wordPop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>
      
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 w-[90%] max-w-2xl mx-auto absolute bottom-[500px] left-1/2 -translate-x-1/2">
        {words.map((word, index) => {
          const isActive = index === currentWordIndex;
          const isPast = index < currentWordIndex;
          
          if (!isActive && !isPast) return null;

          return (
            <div key={index} className="relative">
              <h2 
                className={`text-3xl md:text-5xl font-black uppercase tracking-tighter leading-[1.1] text-center transition-all duration-100
                  ${isActive 
                    ? 'animate-spring-pop text-white z-10 drop-shadow-[0_0_20px_var(--color-energy-cyan)]' 
                    : 'text-white/90 scale-95 opacity-80'}`}
                style={{ 
                  textShadow: isActive 
                    ? '4px 4px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 8px 20px rgba(0,0,0,0.9)'
                    : '2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 4px 10px rgba(0,0,0,0.8)',
                  WebkitTextStroke: isActive ? '2px #000' : '1px #000'
                }}
              >
                {word}
              </h2>
            </div>
          );
        })}
      </div>
    </>
  );
}

function LiveOverlay() {
  const [overlayState, setOverlayState] = useState<{ emotion: string | null, text: string | null, overlayType: string, imageUrl?: string | null }>({ emotion: null, text: null, overlayType: 'cinematic_text', imageUrl: null });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    socket.on('show_overlay', (data) => {
      console.log('Recebido overlay:', data);
      setOverlayState({ emotion: data.emotion, text: data.text, overlayType: data.type || 'cinematic_text', imageUrl: data.imageUrl });
      setIsVisible(true);
      
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 4000);
    });

    return () => {
      socket.off('show_overlay');
    };
  }, []);

  const { emotion, text, overlayType, imageUrl } = overlayState;

  if (!isVisible || !emotion) {
    return <div className="w-screen h-screen bg-transparent transition-opacity duration-300 opacity-0" />;
  }

  return (
    <div className="w-screen h-screen overflow-hidden flex items-center justify-center bg-transparent pointer-events-none transition-opacity duration-300 opacity-100">
      
      {/* Texto Cinematográfico (Legenda Dinâmica Estilo TikTok Hormozi) */}
      {overlayType === 'cinematic_text' && (
        <div className="absolute inset-0 flex items-end justify-center pointer-events-none pb-20">
          <div className="w-full flex flex-col items-center justify-center drop-shadow-2xl">
            <DynamicCaptions text={text || emotion} />
          </div>
        </div>
      )}

      {/* Glitch Extremo (Para surtos/tensão extrema) */}
      {overlayType === 'glitch' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-40 animate-glass-fade-in">
           {/* Vignette Sombreado nas Bordas para não lavar o rosto do criador */}
           <div className="absolute inset-0 shadow-[inset_0_0_200px_rgba(255,0,85,0.7)] bg-black/50 backdrop-blur-[4px] animate-pulse z-0"></div>
           
           <div className="relative z-10 animate-kinetic-pop">
              <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter mix-blend-overlay">
                {text || 'ERRO_SISTEMA'}
              </h1>
              {/* Fake Glitch Layers */}
              <h1 className="text-4xl md:text-6xl font-black text-[var(--color-energy-magenta)] uppercase tracking-tighter absolute top-0 left-[6px] opacity-80 animate-bounce mix-blend-screen drop-shadow-[0_0_15px_var(--color-energy-magenta)]">
                {text || 'ERRO_SISTEMA'}
              </h1>
              <h1 className="text-4xl md:text-6xl font-black text-[var(--color-energy-cyan)] uppercase tracking-tighter absolute top-0 -left-[6px] opacity-80 animate-ping mix-blend-screen drop-shadow-[0_0_15px_var(--color-energy-cyan)]">
                {text || 'ERRO_SISTEMA'}
              </h1>
           </div>
        </div>
      )}

      {/* Alerta Lateral (Para Micro-retenção) */}
      {overlayType === 'alert' && (
        <div className="absolute top-[180px] right-[140px] animate-slide-in-ease">
           <div className="bg-black/60 backdrop-blur-xl border border-[var(--color-energy-cyan)]/50 text-white px-6 py-3 rounded-2xl shadow-[inset_0_0_20px_rgba(0,240,255,0.2),0_0_25px_var(--color-energy-cyan)] flex items-center gap-3">
              <span className="text-lg drop-shadow-[0_0_5px_var(--color-energy-cyan)]">⚠️</span>
              <span className="font-black uppercase tracking-widest text-base" style={{ textShadow: '2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}>{text || 'ATENÇÃO'}</span>
           </div>
        </div>
      )}

      {/* Imagem B-Roll Pop (Cartão Flutuante no canto superior esquerdo da Safe Zone TikTok) */}
      {overlayType === 'image_pop' && imageUrl && (
        <div className="absolute top-[200px] left-[140px] pointer-events-none perspective-[1000px] z-50">
          <div className="animate-kinetic-pop max-w-[350px] flex items-center justify-center p-3 rounded-[1.5rem] bg-black/50 backdrop-blur-2xl shadow-[inset_0_0_15px_rgba(255,255,255,0.1),0_20px_40px_-10px_rgba(0,0,0,0.9),0_0_20px_rgba(0,240,255,0.5)] border border-[var(--color-energy-cyan)]/60 origin-top-left rotate-[-2deg] transition-transform animate-neon-pulse">
             <img src={imageUrl} alt="B-Roll Overlay" className="rounded-xl shadow-inner object-cover max-h-[300px] w-auto" />
             {/* Efeito de Reflexo no Vidro (Glass) */}
             <div className="absolute inset-0 rounded-[1.5rem] bg-gradient-to-tr from-white/20 to-transparent pointer-events-none mix-blend-overlay"></div>
          </div>
        </div>
      )}

      {/* Premium Event (Victory / Gold) - O Zoneamento Sagrado */}
      {overlayType === 'victory' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-50 animate-glass-fade-in">
           <div className="absolute inset-0 bg-black/70 backdrop-blur-md z-0"></div>
           <div className="relative z-10 animate-kinetic-pop flex flex-col items-center">
              <div className="bg-gradient-to-b from-black/80 to-black/40 backdrop-blur-3xl border-4 border-[#ffd700]/70 rounded-[3rem] px-10 py-6 shadow-[inset_0_0_50px_rgba(255,215,0,0.2),0_0_80px_var(--color-luxury-gold)] animate-neon-pulse text-center transform hover:scale-105 transition-transform duration-500">
                 <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter bg-gradient-to-r from-[#ffd700] via-[#fff8dc] to-[#ffd700] bg-[length:200%_auto] bg-clip-text text-transparent animate-text-shimmer" style={{ filter: 'drop-shadow(0 10px 20px rgba(255,215,0,0.4))' }}>
                   {text || 'VITÓRIA'}
                 </h1>
              </div>
              <div className="mt-5 text-xl font-black text-[#ffd700] tracking-widest uppercase animate-pulse drop-shadow-[0_0_10px_var(--color-luxury-gold)]">
                 ALERTA DE PRESTÍGIO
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
      `}} />
      <Suspense fallback={<div className="w-screen h-screen bg-transparent" />}>
        <LiveOverlay />
      </Suspense>
    </>
  );
}
