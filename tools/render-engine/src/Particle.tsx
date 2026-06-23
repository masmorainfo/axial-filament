import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, random, Audio, staticFile } from 'remotion';

export const Particle: React.FC<{ emotion: string }> = ({ emotion }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  
  const globalOpacity = interpolate(frame, [0, 15, durationInFrames - 15, durationInFrames], [0, 1, 1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });

  // Definir cor neon vibrante com base na emoção
  let particleColor = '255, 255, 255';
  if (emotion === 'revelacao' || emotion === 'choque' || emotion === 'verdade_dura') {
    particleColor = '245, 158, 11'; // Amber
  } else if (emotion === 'suspense' || emotion === 'reflexao') {
    particleColor = '168, 85, 247'; // Purple
  } else if (emotion === 'humor') {
    particleColor = '236, 72, 153'; // Pink
  } else {
    particleColor = '56, 189, 248'; // Light Blue
  }

  // Generate 40 neon bubbles
  const particles = new Array(40).fill(0).map((_, i) => {
    const size = 10 + random(i) * 30; // 10px to 40px
    const startX = random(i + 100) < 0.5 ? random(i + 150) * 25 : 75 + random(i + 150) * 25;
    const startY = 110 - random(i + 200) * 40;
    const speed = 1 + random(i + 300) * 2;
    const wobbleSpeed = 0.05 + random(i + 400) * 0.05;
    const wobbleAmp = 10 + random(i + 500) * 20;
    const opacitySeed = 0.5 + random(i + 700) * 0.5;

    return { size, startX, startY, speed, wobbleSpeed, wobbleAmp, opacitySeed };
  });

  return (
    <AbsoluteFill style={{ opacity: globalOpacity, overflow: 'hidden' }}>
      {particles.map((p, i) => {
        const y = p.startY - (frame * p.speed * 0.5);
        const x = p.startX + Math.sin(frame * p.wobbleSpeed) * (p.wobbleAmp / 10);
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
              background: `rgba(${particleColor}, 0.7)`,
              borderRadius: '50%',
              border: `1px solid rgba(255, 255, 255, 0.8)`,
              boxShadow: `0 0 ${p.size * 1.5}px rgba(${particleColor}, 0.9), inset 0 0 ${p.size/2}px rgba(255,255,255,0.8)`,
              opacity: particleOpacity,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
