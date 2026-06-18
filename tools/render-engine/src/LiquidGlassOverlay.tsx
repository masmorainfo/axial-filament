import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig, Img } from 'remotion';

export const LiquidGlassOverlay: React.FC<{ text?: string, emotion?: string, imageUrl?: string }> = ({ text, emotion, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animação de entrada super fluída (molas/springs de acordo com a premissa de micro-animações do iOS)
  const entrance = spring({
    frame,
    fps,
    config: {
      damping: 12,
      stiffness: 150,
      mass: 0.5,
    },
  });

  // Floating continuous animation para dar vida ao overlay (Dynamic Motion)
  const floatY = Math.sin(frame / 15) * 10;
  
  // Decide o tint (tom do vidro) baseado no "Mapa Emocional"
  let tintColor = 'rgba(255, 255, 255, 0.1)';
  let borderColor = 'rgba(255, 255, 255, 0.3)';
  
  if (emotion === 'suspense') {
    tintColor = 'rgba(150, 0, 0, 0.2)';
    borderColor = 'rgba(255, 50, 50, 0.4)';
  } else if (emotion === 'humor') {
    tintColor = 'rgba(255, 200, 0, 0.2)';
    borderColor = 'rgba(255, 255, 100, 0.5)';
  } else if (emotion === 'quebra_expectativa') {
    tintColor = 'rgba(0, 200, 255, 0.2)';
    borderColor = 'rgba(100, 255, 255, 0.5)';
  }

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        style={{
          transform: `scale(${entrance}) translateY(${floatY}px)`,
          opacity: entrance,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '30px',
          padding: '50px 80px',
          borderRadius: '40px', // Bordas bem arredondadas, típico de cartões de vidro do iOS
          
          // === O EFEITO LIQUID GLASS ===
          // Fundo semi-transparente que mescla o Tint Color
          background: `linear-gradient(135deg, ${tintColor}, rgba(255,255,255,0.02))`,
          // O poder do vidro: Blur pesado e Saturação aumentada
          backdropFilter: 'blur(40px) saturate(200%)',
          WebkitBackdropFilter: 'blur(40px) saturate(200%)', // Suporte Safari/OBS
          // Reflexão na borda simulando luz no vidro
          border: `1.5px solid ${borderColor}`,
          // Sombras compostas: uma para o fundo projetar no vídeo, outra interna (inset) simulando volume
          boxShadow: '0 30px 60px rgba(0,0,0,0.3), inset 0 2px 20px rgba(255,255,255,0.1)',
        }}
      >
        {imageUrl && (
          <Img 
            src={imageUrl} 
            style={{ 
              width: '240px', 
              height: '240px', 
              objectFit: 'cover', 
              borderRadius: '30px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }} 
          />
        )}
        
        {text && (
          <h1
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontWeight: 800,
              fontSize: '72px',
              color: '#ffffff',
              margin: 0,
              textShadow: '0 8px 30px rgba(0,0,0,0.4)', // Sombra para garantir legibilidade
              textAlign: 'center',
              lineHeight: 1.1,
              maxWidth: '800px',
            }}
          >
            {text}
          </h1>
        )}
      </div>
    </AbsoluteFill>
  );
};
