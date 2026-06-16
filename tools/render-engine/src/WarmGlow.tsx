import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const WarmGlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeDuration = 30; // 1 second fade
  
  const opacity = interpolate(
    frame,
    [0, fadeDuration, durationInFrames - fadeDuration, durationInFrames],
    [0, 0.8, 0.8, 0], // Max opacity 80% to keep it subtle
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        opacity,
        backgroundColor: '#FF8C00', // Deep warm orange
        mixBlendMode: 'overlay', // Applies warmth without washing out contrast
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
};
