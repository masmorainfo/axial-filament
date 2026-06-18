import { Composition } from "remotion";
import { TimelineOrchestrator } from "./TimelineOrchestrator";

// Define o formato esperado (Payload do Render)
export type TimelineItem = {
  start_time_estimate: number;
  text_snippet: string;
  emotion_tag: string;
  suggested_overlay_type: string;
  density_weight: number;
  customImageUrl?: string;
};

export type RenderPayload = {
  timeline: TimelineItem[];
};

const fps = 30;

// Um mock inicial para testar no preview do Remotion
const defaultProps: RenderPayload = {
  timeline: [
    {
      start_time_estimate: 2,
      text_snippet: "Isso é um teste de suspense...",
      emotion_tag: "suspense",
      suggested_overlay_type: "fx",
      density_weight: 8,
    },
    {
      start_time_estimate: 6,
      text_snippet: "Revelação chocante!",
      emotion_tag: "revelacao",
      suggested_overlay_type: "cinematic_text",
      density_weight: 5,
    },
    {
      start_time_estimate: 10,
      text_snippet: "Mágica no ar",
      emotion_tag: "curiosidade",
      suggested_overlay_type: "particle",
      density_weight: 4,
    },
    {
      start_time_estimate: 11,
      text_snippet: "Isso muda tudo!",
      emotion_tag: "suspense",
      suggested_overlay_type: "liquid_glass",
      density_weight: 8,
      customImageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop"
    },
  ],
};

// Duração padrão para o teste: 15 segundos = 450 frames
const durationInFrames = 15 * fps;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainTimeline"
        component={TimelineOrchestrator}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1080}
        height={1920}
        defaultProps={defaultProps}
      />
    </>
  );
};
