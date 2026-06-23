import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const Vignette: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeDuration = 30; // 1 second fade
  
  // Fade in at start, fade out at end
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
        background: 'radial-gradient(circle, transparent 40%, rgba(0, 0, 0, 0.85) 100%)',
        pointerEvents: 'none',
        zIndex: 10,
      }}
    />
  );
};
