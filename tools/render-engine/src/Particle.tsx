import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, random, Audio, staticFile } from 'remotion';

export const Particle: React.FC<{ emotion: string }> = ({ emotion }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  
  // Fade global do overlay inteiro
  const globalOpacity = interpolate(frame, [0, 15, durationInFrames - 15, durationInFrames], [0, 1, 1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });

  // Cores quentes/mágicas
  const baseColor1 = emotion === 'curiosidade' ? 'rgba(139, 92, 246, ' : 'rgba(245, 158, 11, ';
  const baseColor2 = emotion === 'curiosidade' ? 'rgba(236, 72, 153, ' : 'rgba(250, 204, 21, ';

  // Gerar array fixo de 40 partículas
  const particles = new Array(40).fill(0).map((_, i) => {
    const size = 5 + random(i) * 15; // 5px a 20px
    // 0-25% ou 75-100% da tela para manter o meio (25-75%) livre
    const startX = random(i + 100) < 0.5 ? random(i + 150) * 25 : 75 + random(i + 150) * 25;
    const startY = 110 - random(i + 200) * 40; // começam mais embaixo (70 a 110%)
    const speed = 1 + random(i + 300) * 2; // velocidade de subida
    const wobbleSpeed = 0.05 + random(i + 400) * 0.05; // velocidade do movimento senoidal
    const wobbleAmp = 10 + random(i + 500) * 20; // amplitude lateral
    const color = random(i + 600) > 0.5 ? baseColor1 : baseColor2;
    const opacitySeed = 0.3 + random(i + 700) * 0.5;

    return { size, startX, startY, speed, wobbleSpeed, wobbleAmp, color, opacitySeed };
  });

  return (
    <AbsoluteFill style={{ opacity: globalOpacity, overflow: 'hidden' }}>
      {particles.map((p, i) => {
        // Cálculo de posição no frame atual
        const y = p.startY - (frame * p.speed * 0.5);
        const x = p.startX + Math.sin(frame * p.wobbleSpeed) * (p.wobbleAmp / 10);
        
        // As partículas piscam levemente
        const particleOpacity = p.opacitySeed + Math.sin(frame * 0.1 + i) * 0.2;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: `${y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: `${p.color}${particleOpacity})`,
              borderRadius: '50%',
              boxShadow: `0 0 ${p.size * 2}px ${p.size}px ${p.color}${particleOpacity * 0.5})`,
              filter: 'blur(1px)',
              mixBlendMode: 'screen'
            }}
          />
        );
      })}
      {/* <Audio src={staticFile("sfx/magic.mp3")} /> */}
    </AbsoluteFill>
  );
};
