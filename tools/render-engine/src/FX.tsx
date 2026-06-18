import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, random, spring, Audio, staticFile } from 'remotion';

export const FX: React.FC<{ emotion: string; variant?: string }> = ({ emotion, variant }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  
  const isGlitch = variant === 'glitch';
  const isHeartbeat = variant === 'heartbeat';

  if (isHeartbeat) {
    // Liquid Glass Heartbeat (Pulsing Frosted Frame)
    const beat1 = spring({ fps, frame, config: { damping: 10, mass: 0.5, stiffness: 200 }, from: 0, to: 1 });
    const beat2 = spring({ fps, frame: frame - 10, config: { damping: 10, mass: 0.5, stiffness: 200 }, from: 0, to: 1 });
    
    const pulseOpacity = interpolate(beat1 + beat2, [0, 1, 2], [0, 1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
    const fadeOut = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: 'clamp' });

    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: fadeOut }}>
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          backgroundColor: `rgba(255, 50, 50, ${pulseOpacity * 0.15})`,
          backdropFilter: `blur(${pulseOpacity * 8}px)`,
          WebkitBackdropFilter: `blur(${pulseOpacity * 8}px)`,
          border: `${pulseOpacity * 4}px solid rgba(255, 100, 100, 0.3)`,
          boxShadow: `inset 0 0 100px rgba(255, 0, 0, ${pulseOpacity * 0.2})`,
        }} />
      </AbsoluteFill>
    );
  }

  if (isGlitch) {
    // Liquid Glass Glitch (Refractive Distortion)
    const intensity = interpolate(frame, [0, 3, 6, 12, 15], [0, 1, 0.2, 0.8, 0], { extrapolateRight: 'clamp' });
    
    const rRed = (random(frame * 0.1) - 0.5) * 40;
    const rCyan = (random(frame * 0.2) - 0.5) * 40;

    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: intensity > 0.05 ? 1 : 0, overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          backgroundColor: 'rgba(255,255,255,0.05)',
        }}>
          <div style={{
            position: 'absolute', width: '100%', height: '100%',
            backgroundColor: 'rgba(255, 0, 50, 0.2)', mixBlendMode: 'screen',
            transform: `translateX(${rRed * intensity}px)`,
            clipPath: `inset(${random(frame + 10) * 80}% 0 ${random(frame + 20) * 80}% 0)`
          }} />
          <div style={{
            position: 'absolute', width: '100%', height: '100%',
            backgroundColor: 'rgba(0, 255, 255, 0.2)', mixBlendMode: 'screen',
            transform: `translateX(${rCyan * intensity}px)`,
            clipPath: `inset(${random(frame + 30) * 80}% 0 ${random(frame + 40) * 80}% 0)`
          }} />
        </div>
      </AbsoluteFill>
    );
  }

  // Premium Liquid Glass Shockwave Effect
  const shockwaveScale = spring({
    fps, frame,
    config: { damping: 100, mass: 0.5, stiffness: 200 },
    from: 0, to: 3
  });
  
  const shockwaveOpacity = interpolate(shockwaveScale, [0, 1, 2.5, 3], [0, 1, 0, 0], { extrapolateRight: 'clamp' });
  const flashOpacity = interpolate(frame, [0, 2, 10], [0, 0.5, 0], { extrapolateRight: 'clamp' });
  
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      {/* Subtle flash */}
      <div style={{
        position: 'absolute', width: '100%', height: '100%',
        backgroundColor: 'rgba(255,255,255,0.8)', opacity: flashOpacity,
      }} />
      
      {/* Liquid Glass Shockwave Ring */}
      <div style={{
        position: 'absolute', width: '400px', height: '400px',
        borderRadius: '50%',
        border: `2px solid rgba(255, 255, 255, 0.4)`,
        transform: `scale(${shockwaveScale})`,
        opacity: shockwaveOpacity,
        background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.05) 100%)',
        boxShadow: `0 8px 32px 0 rgba(255, 255, 255, 0.2), inset 0 0 20px rgba(255, 255, 255, 0.1)`,
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }} />
    </AbsoluteFill>
  );
};
