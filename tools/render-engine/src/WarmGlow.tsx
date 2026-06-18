import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const WarmGlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeDuration = 30; // 1 second fade
  
  const opacity = interpolate(
    frame,
    [0, fadeDuration, durationInFrames - fadeDuration, durationInFrames],
    [0, 1, 1, 0], 
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        opacity,
        backdropFilter: 'brightness(1.1) sepia(0.5) saturate(1.5) blur(5px)',
        WebkitBackdropFilter: 'brightness(1.1) sepia(0.5) saturate(1.5) blur(5px)',
        backgroundColor: 'rgba(255, 140, 0, 0.1)',
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
};
