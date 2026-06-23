import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig, Img, interpolate } from 'remotion';

export const ContextualPremiumOverlay: React.FC<{ text?: string, emotion?: string, imageUrl?: string }> = ({ text, emotion, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animação de entrada super fluída (molas/springs de acordo com a premissa de micro-animações do iOS)
  // Damping alto, mass um pouco maior para um movimento mais deliberado e "pesado"
  const entrance = spring({
    frame,
    fps,
    config: {
      damping: 14,
      stiffness: 120,
      mass: 0.8,
    },
  });

  // Fade in lento para o background void
  const bgOpacity = interpolate(frame, [0, fps], [0, 1], { extrapolateRight: 'clamp' });

  // Floating continuous animation para dar vida ao overlay (Dynamic Motion, slow orbit)
  const floatY = Math.sin(frame / 30) * 15;
  const floatRotate = Math.sin(frame / 45) * 1;
  
  // Decide o tint baseado no emotion (Golden shaft / Iridescent bloom)
  // Base void é sempre escuro (#05060a). A cor principal dita a luz.
  let primaryColor = '#ffb24d'; // Ember gold / Divine accent
  let accentColor = '#ff7a18';
  
  if (emotion === 'quebra_expectativa' || emotion === 'revelacao') {
    primaryColor = '#4fc3ff'; // Iridescent cyan
    accentColor = '#8a6bff'; // Violet
  } else if (emotion === 'choque' || emotion === 'verdade_dura') {
    primaryColor = '#ff2a2a'; // Danger accent
    accentColor = '#ff0000';
  }

  // Efeito de pulso de luz (Bloom)
  const bloomOpacity = interpolate(
    Math.sin(frame / 10),
    [-1, 1],
    [0.1, 0.3]
  );

  return (
    <AbsoluteFill style={{ 
        backgroundColor: `rgba(5, 6, 10, ${bgOpacity})`, // Angelcore Void
        justifyContent: 'center', 
        alignItems: 'center' 
    }}>
      {/* Luz volumétrica de fundo (Bloom / Divine Shaft) */}
      <div style={{
          position: 'absolute',
          width: '200%',
          height: '200%',
          background: `radial-gradient(circle at center, ${primaryColor} 0%, transparent 60%)`,
          opacity: bloomOpacity * entrance,
          mixBlendMode: 'screen',
          transform: `scale(${interpolate(entrance, [0, 1], [0.8, 1])})`,
          pointerEvents: 'none'
      }} />
      {/* Container de Vidro Líquido (Liquid Glass Design) */}
      <div
        style={{
          transform: `scale(${entrance}) translateY(${floatY}px) rotate(${floatRotate}deg)`,
          opacity: entrance,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '40px',
          padding: '60px 80px',
          borderRadius: '48px', // Extremamente arredondado (iOS Liquid Glass)
          
          // Efeito Liquid Glass: Tonalidade leve puxando pra cor da luz, blur altíssimo
          background: `linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))`,
          backdropFilter: 'blur(60px) saturate(220%)',
          WebkitBackdropFilter: 'blur(60px) saturate(220%)', 
          
          // Bordas duplas óticas simulando espessura do vidro
          border: `1px solid rgba(255, 255, 255, 0.2)`,
          borderTop: `1.5px solid rgba(255, 255, 255, 0.4)`,
          
          // Sombras dramáticas (depth) e luz refletida (inset)
          boxShadow: `
            0 40px 80px rgba(0,0,0,0.5), 
            inset 0 4px 30px rgba(255,255,255,0.1),
            0 0 100px ${primaryColor}40
          `,
          zIndex: 10
        }}
      >
        {imageUrl && (
          <div style={{
             position: 'relative',
             borderRadius: '40px',
             padding: '8px',
             background: 'rgba(255,255,255,0.05)',
             boxShadow: 'inset 0 2px 10px rgba(255,255,255,0.1)'
          }}>
            <Img
              src={imageUrl}
              style={{ 
              width: '320px', 
              height: '320px', 
              objectFit: 'cover', 
              borderRadius: '32px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
              // Leve contorno interno ótico
              outline: '1px solid rgba(255,255,255,0.1)',
              outlineOffset: '-1px'
              }} />
          </div>
        )}
        
        {text && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontWeight: 600,
                fontSize: '24px',
                letterSpacing: '8px',
                textTransform: 'uppercase',
                color: accentColor,
                margin: '0 0 16px 0',
                textShadow: `0 0 20px ${accentColor}`,
                opacity: 0.9
            }}>
                Momento de Ouro
            </h2>
            <h1
                style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontWeight: 800,
                fontSize: '64px',
                color: '#ffffff',
                margin: 0,
                textShadow: '0 10px 40px rgba(0,0,0,0.8), 0 0 20px rgba(255,255,255,0.2)', 
                textAlign: 'center',
                lineHeight: 1.1,
                maxWidth: '900px',
                }}
            >
                {text}
            </h1>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
