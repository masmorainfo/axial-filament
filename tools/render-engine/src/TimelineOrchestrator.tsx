import { AbsoluteFill, Sequence, useVideoConfig, Solid } from "remotion";
import { RenderPayload } from "./Root";
import { CinematicText } from "./CinematicText";
import { Particle } from "./Particle";
import { FX } from "./FX";
import { ImagePop } from "./ImagePop";
import { Vignette } from "./Vignette";
import { WarmGlow } from "./WarmGlow";
import { BRoll } from "./BRoll";
import { LiquidGlassOverlay } from "./LiquidGlassOverlay";
import { ContextualPremiumOverlay } from "./ContextualPremiumOverlay";

export const TimelineOrchestrator: React.FC<RenderPayload> = ({ timeline }) => {
  const { fps } = useVideoConfig();

  // Duração padrão para os efeitos: 3 segundos (90 frames)
  const effectDuration = 3 * fps;

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      {timeline.map((item, index) => {
        const startFrame = item.start_time_estimate * fps;

        return (
          <Sequence
            key={index}
            from={startFrame}
            durationInFrames={effectDuration}
            premountFor={88}>
            {item.suggested_overlay_type === "cinematic_text" && (
              <CinematicText
                text={item.text_snippet}
                emotion={item.emotion_tag}
              />
            )}
            {item.suggested_overlay_type === "particle" && (
              <Particle emotion={item.emotion_tag} />
            )}
            {item.suggested_overlay_type === "fx" && (
              <FX emotion={item.emotion_tag} />
            )}
            {item.suggested_overlay_type === "image_pop" && (
              <ImagePop
                emotion={item.emotion_tag}
                imageUrl={item.customImageUrl}
              />
            )}
            {item.suggested_overlay_type === "glitch" && (
              <FX emotion={item.emotion_tag} variant="glitch" />
            )}
            {item.suggested_overlay_type === "heartbeat" && (
              <FX emotion={item.emotion_tag} variant="heartbeat" />
            )}
            {item.suggested_overlay_type === "vignette" && <Vignette />}
            {item.suggested_overlay_type === "warm_glow" && <WarmGlow />}
            {item.suggested_overlay_type === "b_roll" && (
              <BRoll imageUrl={item.customImageUrl} text={item.text_snippet} />
            )}
            {item.suggested_overlay_type === "liquid_glass" && (
              <LiquidGlassOverlay
                text={item.text_snippet}
                emotion={item.emotion_tag}
                imageUrl={item.customImageUrl}
              />
            )}
            {item.suggested_overlay_type === "contextual_premium" && (
              <ContextualPremiumOverlay
                text={item.text_snippet}
                emotion={item.emotion_tag}
                imageUrl={item.customImageUrl}
              />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
