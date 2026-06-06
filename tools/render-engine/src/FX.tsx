import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, random, spring, Audio, staticFile } from 'remotion';

export const FX: React.FC<{ emotion: string; variant?: string }> = ({ emotion, variant }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  
  const isGlitch = variant === 'glitch';
  const isHeartbeat = variant === 'heartbeat';

  if (isHeartbeat) {
    // Efeito de Tensão / Heartbeat (Vinheta pulsante)
    // Simula duas batidas rápidas de coração (lub-dub)
    const beat1 = spring({ fps, frame, config: { damping: 10, mass: 0.5, stiffness: 200 }, from: 0, to: 1 });
    const beat2 = spring({ fps, frame: frame - 10, config: { damping: 10, mass: 0.5, stiffness: 200 }, from: 0, to: 1 });
    
    // Opacidade da vinheta que acompanha as batidas
    const vignetteOpacity = interpolate(beat1 + beat2, [0, 1, 2], [0, 0.8, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
    const fadeOut = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: 'clamp' });

    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: fadeOut }}>
        {/* Vinheta Vermelha Pulsante */}
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          background: 'radial-gradient(circle, transparent 40%, rgba(200, 0, 0, 0.4) 100%)',
          opacity: vignetteOpacity,
          mixBlendMode: 'multiply'
        }} />
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          boxShadow: `inset 0 0 150px rgba(255, 0, 0, ${vignetteOpacity * 0.5})`,
          mixBlendMode: 'overlay'
        }} />
        {/* <Audio src={staticFile("sfx/heartbeat.mp3")} loop /> */}
      </AbsoluteFill>
    );
  }

  if (isGlitch) {
    // Cinematic Glitch Effect (Chromatic Aberration + Static)
    // Ocorre rapidamente no início
    const intensity = interpolate(frame, [0, 3, 6, 12, 15], [0, 1, 0.2, 0.8, 0], { extrapolateRight: 'clamp' });
    
    // Deslocamentos (Chromatic Aberration) baseados em noise
    const rRed = (random(frame * 0.1) - 0.5) * 60;
    const rCyan = (random(frame * 0.2) - 0.5) * 60;
    
    // Ruído/Static Scanline
    const staticOpacity = interpolate(random(frame), [0, 1], [0.05, 0.15]) * intensity;

    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: intensity > 0.05 ? 1 : 0, overflow: 'hidden' }}>
        {/* Camada Vermelha */}
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          backgroundColor: 'rgba(255, 0, 0, 0.3)', mixBlendMode: 'screen',
          transform: `translateX(${rRed * intensity}px)`,
          clipPath: `inset(${random(frame + 10) * 80}% 0 ${random(frame + 20) * 80}% 0)`
        }} />
        {/* Camada Ciano */}
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          backgroundColor: 'rgba(0, 255, 255, 0.3)', mixBlendMode: 'screen',
          transform: `translateX(${rCyan * intensity}px)`,
          clipPath: `inset(${random(frame + 30) * 80}% 0 ${random(frame + 40) * 80}% 0)`
        }} />
        {/* Scanlines / Static */}
        <div style={{
          position: 'absolute', width: '100%', height: '100%',
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.2) 2px, rgba(255,255,255,0.2) 4px)',
          opacity: staticOpacity,
          mixBlendMode: 'overlay'
        }} />
        {/* <Audio src={staticFile("sfx/glitch.mp3")} /> */}
      </AbsoluteFill>
    );
  }

  // Premium Impact / Shockwave Effect (Default FX)
  const shockwaveScale = spring({
    fps, frame,
    config: { damping: 100, mass: 0.5, stiffness: 200 },
    from: 0, to: 3
  });
  
  const shockwaveOpacity = interpolate(shockwaveScale, [0, 1, 2.5, 3], [0, 1, 0, 0], { extrapolateRight: 'clamp' });
  const flashOpacity = interpolate(frame, [0, 2, 10], [0, 1, 0], { extrapolateRight: 'clamp' });
  
  const color = emotion === 'amor' ? '#EC4899' : '#38BDF8';

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      {/* Flash Brilhante inicial */}
      <div style={{
        position: 'absolute', width: '100%', height: '100%',
        backgroundColor: '#FFF', opacity: flashOpacity, mixBlendMode: 'overlay'
      }} />
      
      {/* Anel de Choque (Shockwave) */}
      <div style={{
        position: 'absolute', width: '400px', height: '400px',
        borderRadius: '50%',
        border: `20px solid ${color}`,
        transform: `scale(${shockwaveScale})`,
        opacity: shockwaveOpacity,
        boxShadow: `0 0 100px ${color}, inset 0 0 50px ${color}`,
        mixBlendMode: 'screen'
      }} />
      {/* <Audio src={staticFile("sfx/whoosh.mp3")} /> */}
    </AbsoluteFill>
  );
};
