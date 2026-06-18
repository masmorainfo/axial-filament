import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, random, Audio, staticFile } from 'remotion';

export const Particle: React.FC<{ emotion: string }> = ({ emotion }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  
  const globalOpacity = interpolate(frame, [0, 15, durationInFrames - 15, durationInFrames], [0, 1, 1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });

  // Generate 40 glass bubbles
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
              background: `linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.05) 100%)`,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.4)',
              boxShadow: `0 8px 32px 0 rgba(0,0,0,0.2), inset 0 0 ${p.size/2}px rgba(255,255,255,0.5)`,
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              opacity: particleOpacity,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
