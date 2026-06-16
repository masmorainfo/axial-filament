import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CinematicText } from './CinematicText';

export const BRoll: React.FC<{ imageUrl?: string, text?: string }> = ({ imageUrl, text }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();

  const fadeDuration = 20;
  const opacity = interpolate(
    frame,
    [0, fadeDuration, durationInFrames - fadeDuration, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Ken Burns scale
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.1]);

  return (
    <AbsoluteFill style={{ opacity, backgroundColor: 'black', overflow: 'hidden' }}>
      {imageUrl ? (
        <Img 
          src={imageUrl} 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            transform: `scale(${scale})`,
            filter: 'brightness(0.6) contrast(1.1)', // Dim slightly for text readability
          }} 
        />
      ) : (
        // Fallback abstract gradient if no image is provided
        <div style={{
          width: '100%',
          height: '100%',
          background: 'linear-gradient(45deg, #1a1a2e, #16213e)',
          transform: `scale(${scale})`
        }} />
      )}
      
      {/* Letterbox for cinematic feel */}
      <div style={{ position: 'absolute', top: 0, width: '100%', height: '12%', backgroundColor: 'black' }} />
      <div style={{ position: 'absolute', bottom: 0, width: '100%', height: '12%', backgroundColor: 'black' }} />

      {/* Render text on top if provided */}
      {text && (
         <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 10 }}>
           <CinematicText text={text} emotion="narrativa" />
         </div>
      )}
    </AbsoluteFill>
  );
};
