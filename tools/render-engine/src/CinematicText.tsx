import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Audio, staticFile } from 'remotion';

export const CinematicText: React.FC<{ text: string, emotion: string }> = ({ text, emotion }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // 1. Slow Zoom suave
  const currentScale = interpolate(frame, [0, durationInFrames], [0.9, 1.1]);

  // 2. Fade in/out
  const fadeIn = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: 'clamp' });
  const opacity = fadeIn * fadeOut;

  // Paleta Cinematográfica e Brilho
  const isImpact = emotion === 'revelacao' || emotion === 'choque';
  const textColor = isImpact ? '#FCD34D' : '#F8FAFC';
  const glowColor = isImpact ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255, 255, 255, 0.2)';

  // Fonte Dinâmica Baseada no Tamanho do Texto
  let dynamicFontSize = '90px';
  if (text.length > 80) dynamicFontSize = '45px';
  else if (text.length > 50) dynamicFontSize = '60px';
  else if (text.length > 25) dynamicFontSize = '75px';

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        style={{
          opacity,
          transform: `scale(${currentScale})`,
          fontSize: dynamicFontSize,
          fontFamily: '"Times New Roman", Times, serif',
          fontWeight: 800,
          color: textColor,
          textTransform: 'uppercase',
          letterSpacing: '5px',
          textShadow: `0px 10px 30px rgba(0,0,0,0.9), 0px 0px 40px ${glowColor}`,
          textAlign: 'center',
          width: '85%',
          lineHeight: '1.3',
          filter: `drop-shadow(0 20px 20px rgba(0,0,0,0.8))`
        }}
      >
        {text}
      </div>
      {/* <Audio src={staticFile("sfx/whoosh.mp3")} /> */}
    </AbsoluteFill>
  );
};
