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
        background: 'radial-gradient(circle, rgba(255, 140, 0, 0.3) 0%, rgba(255, 140, 0, 0) 70%)',
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
};
