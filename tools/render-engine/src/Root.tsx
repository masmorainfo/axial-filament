import { Composition } from "remotion";
import { TimelineOrchestrator } from "./TimelineOrchestrator";

import { z } from "zod";

// Define o formato esperado via Zod para que o Remotion Studio crie a UI
export const timelineItemSchema = z.object({
  start_time_estimate: z.number().min(0).step(0.1),
  text_snippet: z.string(),
  emotion_tag: z.string(),
  suggested_overlay_type: z.string(),
  density_weight: z.number().min(0).max(10).step(1),
  customImageUrl: z.string().optional(),
});

export const renderPayloadSchema = z.object({
  timeline: z.array(timelineItemSchema),
});

export type TimelineItem = z.infer<typeof timelineItemSchema>;
export type RenderPayload = z.infer<typeof renderPayloadSchema>;

const fps = 30;

// Um mock inicial para testar no preview do Remotion
const baseDefaultProps: RenderPayload = {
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
      customImageUrl:
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop",
    },
  ],
};

// Lê props da URL manualmente para o Studio, já que o Remotion não faz isso nativamente via query param
let urlProps = {};
if (typeof window !== "undefined") {
  const urlParams = new URLSearchParams(window.location.search);
  const propsParam = urlParams.get("props");
  if (propsParam) {
    try {
      urlProps = JSON.parse(propsParam); // a URL já foi decodificada pelo URLSearchParams
    } catch (e) {
      console.error("Failed to parse URL props:", e);
    }
  }
}

// Merge props da URL com os mocks iniciais
const dynamicProps = { ...baseDefaultProps, ...urlProps } as RenderPayload;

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
        defaultProps={dynamicProps}
        schema={renderPayloadSchema}
      />
    </>
  );
};
