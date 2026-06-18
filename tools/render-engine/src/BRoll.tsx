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
    <AbsoluteFill style={{ opacity, backgroundColor: 'transparent', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{
        position: 'relative',
        width: '90%',
        height: '80%',
        borderRadius: '40px',
        overflow: 'hidden',
        boxShadow: '0 40px 80px rgba(0,0,0,0.5)',
        border: '2px solid rgba(255,255,255,0.2)',
      }}>
        {imageUrl ? (
          <Img 
            src={imageUrl} 
            style={{ 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              transform: `scale(${scale})`,
              filter: 'brightness(0.7) contrast(1.1)', // Dim slightly for text readability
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
        
        {/* Liquid Glass Letterbox top */}
        <div style={{ 
          position: 'absolute', 
          top: 0, 
          width: '100%', 
          height: '15%', 
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }} />
        
        {/* Liquid Glass Letterbox bottom */}
        <div style={{ 
          position: 'absolute', 
          bottom: 0, 
          width: '100%', 
          height: '15%', 
          background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }} />

        {/* Render text on top if provided */}
        {text && (
           <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 10 }}>
             <CinematicText text={text} emotion="narrativa" />
           </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
