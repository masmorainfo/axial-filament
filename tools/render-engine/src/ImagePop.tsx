import { AbsoluteFill, spring, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const ImagePop: React.FC<{ emotion: string; imageUrl?: string }> = ({ emotion, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // 1. Entrance animation (Bounce & Scale)
  const scaleIn = spring({
    fps,
    frame,
    config: { damping: 12, mass: 0.8, stiffness: 150 },
    from: 0,
    to: 1,
  });

  // 2. Exit animation (Shrink & Fly away)
  const isExiting = frame > durationInFrames - 20;
  const exitProgress = isExiting 
    ? spring({
        fps,
        frame: frame - (durationInFrames - 20),
        config: { damping: 15, mass: 1 },
        from: 0,
        to: 1,
      }) 
    : 0;
    
  const currentScale = scaleIn * (1 - exitProgress);
  const exitY = interpolate(exitProgress, [0, 1], [0, -300]);
  const exitOpacity = interpolate(exitProgress, [0, 0.8, 1], [1, 0, 0]);

  // 3. Idle Floating and Wobble (Livens up the image while it stays on screen)
  const floatY = Math.sin(frame / 10) * 15;
  const wobbleRotation = Math.sin(frame / 15) * 5; // degrees
  const entranceRotation = interpolate(scaleIn, [0, 1], [-20, 0]);
  
  const totalRotation = entranceRotation + wobbleRotation;
  const totalY = floatY + exitY;

  // 4. Styling based on emotion
  const glowColor = emotion === 'amor' || emotion === 'surpresa' ? 'rgba(236, 72, 153, 0.8)' : 'rgba(168, 85, 247, 0.8)';

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center', paddingTop: '15%', perspective: 1000 }}>
      {/* Halo / Glow effect behind the image */}
      <div
        style={{
          position: 'absolute',
          width: '450px',
          height: '450px',
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          transform: `scale(${scaleIn * 1.5})`,
          opacity: scaleIn * 0.5 * (1 - exitProgress),
          mixBlendMode: 'screen',
        }}
      />
      
      {/* Main Image Container */}
      <div
        style={{
          transform: `translateY(${totalY}px) scale(${currentScale}) rotate(${totalRotation}deg)`,
          opacity: exitOpacity,
          width: '350px',
          height: '350px',
          // Liquid Glass effect for ImagePop
          background: `linear-gradient(135deg, ${glowColor.replace('0.8', '0.2')}, rgba(255,255,255,0.05))`,
          backdropFilter: 'blur(40px) saturate(200%)',
          WebkitBackdropFilter: 'blur(40px) saturate(200%)',
          border: `2px solid ${glowColor.replace('0.8', '0.5')}`,
          borderRadius: '50px',
          boxShadow: `0 30px 60px rgba(0,0,0,0.6), inset 0 4px 20px rgba(255,255,255,0.2)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          color: '#FFF',
          fontFamily: 'system-ui, sans-serif',
          overflow: 'hidden',
          position: 'relative',
          padding: '10px'
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt={emotion} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '40px' }} />
        ) : (
          <>
            <span style={{ fontSize: '80px', marginBottom: '20px', filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.5))' }}>
              ✨🐻✨
            </span>
            <span style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '2px', textTransform: 'uppercase', textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
              {emotion}
            </span>
          </>
        )}

        {/* Shine overlay */}
        <div 
          style={{
            position: 'absolute',
            top: '-50%', left: '-50%', right: '-50%', bottom: '-50%',
            background: 'linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.2) 50%, transparent 60%)',
            transform: `translateX(${interpolate(frame % 60, [0, 60], [-100, 100])}%)`,
            pointerEvents: 'none'
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
