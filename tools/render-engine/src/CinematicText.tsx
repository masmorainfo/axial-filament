import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Sequence } from 'remotion';

// Helper component to render a single text chunk with its own animation
const TextChunk: React.FC<{ text: string, emotion: string, duration: number }> = ({ text, emotion, duration }) => {
  const frame = useCurrentFrame();

  // Subtle floating and zoom
  const currentScale = interpolate(frame, [0, duration], [0.95, 1.05]);
  const floatY = Math.sin(frame / 10) * 5;

  // Faster fade in/out for chunks
  const fadeDuration = Math.min(10, Math.floor(duration / 3));
  const fadeIn = interpolate(frame, [0, fadeDuration], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [duration - fadeDuration, duration], [1, 0], { extrapolateLeft: 'clamp' });
  const opacity = fadeIn * fadeOut;

  // Fofura/Delicate Palette
  let textColor = '#FFFFFF';
  let glowColor = 'rgba(236, 72, 153, 0.5)'; // Pink glow default

  if (emotion === 'revelacao' || emotion === 'choque' || emotion === 'verdade_dura' || emotion === 'quebra_expectativa') {
    textColor = '#FDF6E3';
    glowColor = 'rgba(245, 158, 11, 0.6)'; // Amber glow
  } else if (emotion === 'curiosidade' || emotion === 'suspense' || emotion === 'reflexao') {
    glowColor = 'rgba(168, 85, 247, 0.6)'; // Purple glow
  } else if (emotion === 'acolhimento' || emotion === 'narrativa') {
    glowColor = 'rgba(56, 189, 248, 0.6)'; // Light blue glow
  }

  // Adjust font size slightly based on chunk length
  let dynamicFontSize = '55px';
  if (text.length > 25) dynamicFontSize = '45px';
  
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        style={{
          opacity,
          transform: `scale(${currentScale}) translateY(${floatY}px)`,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px 50px',
          borderRadius: '999px',
          // Liquid Glass "Dark Pill" effect - optimized for OBS Studio
          background: `rgba(20, 20, 20, 0.5)`,
          backdropFilter: 'blur(30px) saturate(200%)',
          WebkitBackdropFilter: 'blur(30px) saturate(200%)',
          border: `1.5px solid ${glowColor.replace('0.6', '0.6')}`,
          boxShadow: `0 20px 50px rgba(0,0,0,0.5), inset 0 2px 10px rgba(255,255,255,0.15), 0 0 30px ${glowColor.replace('0.6', '0.4')}`,
        }}
      >
        <div
          style={{
            fontSize: dynamicFontSize,
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontWeight: 800,
            color: textColor,
            textTransform: 'uppercase',
            letterSpacing: '3px',
            textShadow: `0px 4px 15px rgba(0,0,0,0.6)`,
            textAlign: 'center',
            maxWidth: '800px',
            lineHeight: '1.2',
            textWrap: 'balance',
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CinematicText: React.FC<{ text: string, emotion: string }> = ({ text, emotion }) => {
  const { durationInFrames } = useVideoConfig();

  // Chunking logic (2 words per chunk for faster reading)
  const words = text.split(' ');
  const chunks = [];
  const wordsPerChunk = 2;
  
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(' '));
  }

  // Se o texto for muito curto, não precisa fatiar o tempo
  if (chunks.length === 0) chunks.push(text);

  const chunkDuration = Math.floor(durationInFrames / chunks.length);

  return (
    <AbsoluteFill>
      {chunks.map((chunk, i) => {
        const startFrame = i * chunkDuration;
        return (
          <Sequence
            key={i}
            from={startFrame}
            durationInFrames={chunkDuration}
            layout="none"
          >
            <TextChunk text={chunk} emotion={emotion} duration={chunkDuration} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
