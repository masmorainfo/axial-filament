"use client";

import React, { useEffect, useState, useRef } from 'react';

export default function LiveScreen() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Polling: O navegador "pergunta" a cada 500ms se existe algum vídeo novo para tocar
  useEffect(() => {
    const interval = setInterval(async () => {
      // Se um vídeo já estiver tocando, ignoramos a checagem até ele terminar
      if (activeVideo) return;

      try {
        const res = await fetch('/api/trigger', { cache: 'no-store' });
        const data = await res.json();
        
        if (data && data.trigger && data.trigger.video) {
          console.log("🎬 Novo gatilho recebido! Tocando:", data.trigger.video);
          setActiveVideo(data.trigger.video);
        }
      } catch (err) {
        console.error("Erro ao checar a fila do OAC:", err);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [activeVideo]);

  // Quando o vídeo chega ao fim, limpamos a tela (volta a ficar 100% transparente)
  const handleVideoEnd = () => {
    setActiveVideo(null);
  };

  return (
    <div className={`w-screen h-screen overflow-hidden flex items-center justify-center ${typeof window !== 'undefined' && window.location.search.includes('chroma') ? 'bg-[#00FF00]' : 'bg-transparent'}`}>
      {/* Aviso invisível no OBS/Live Studio para garantir que a tela está verde se não suportar Alpha nativo.
          O bg-transparent permite que softwares modernos peguem o alpha direto. */}
      {activeVideo && (
        <video 
          ref={videoRef}
          src={activeVideo} 
          autoPlay 
          playsInline
          muted // Videos transparentes de overlay não têm áudio no momento, e autoplay requer muted
          onEnded={handleVideoEnd}
          className="w-full h-full object-cover bg-transparent"
        />
      )}
    </div>
  );
}
