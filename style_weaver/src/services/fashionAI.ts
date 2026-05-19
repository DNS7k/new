import { supabase } from '@/integrations/supabase/client';
import type { DetectedMetadata } from '@/types/product';

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function analyzeGarment(file: File): Promise<DetectedMetadata> {
  const image_base64 = await fileToBase64(file);

  const { data, error } = await supabase.functions.invoke('analyze-garment', {
    body: { image_base64 },
  });

  if (error) throw new Error(error.message || 'Erro ao analisar peça');
  if (data?.error) throw new Error(data.error);

  return data.metadata;
}

export async function generateContent(
  type: string,
  metadata: DetectedMetadata,
  modelPreset: string,
  backgroundPreset: string,
  file?: File
): Promise<{ image_url?: string; prompt: string }> {
  let image_base64: string | undefined;
  if (file) {
    image_base64 = await fileToBase64(file);
  }

  const { data, error } = await supabase.functions.invoke('generate-content', {
    body: { type, metadata, model_preset: modelPreset, background_preset: backgroundPreset, image_base64 },
  });

  if (error) throw new Error(error.message || 'Erro ao gerar conteúdo');
  if (data?.error) throw new Error(data.error);

  return data;
}

// Build video prompt from metadata (same logic as edge function for images)
function buildVideoPrompt(
  metadata: DetectedMetadata,
  modelPreset: string,
  backgroundPreset: string
): string {
  const modelDescriptions: Record<string, string> = {
    blonde_slim_natural: "a slim blonde woman, 25 years old, natural makeup, confident expression",
    brunette_curvy: "a curvy brunette woman, 28 years old, subtle makeup, warm smile",
    redhead_editorial: "a redhead woman, 23 years old, editorial makeup, striking features",
    diverse_inclusive: "a diverse group of models with different body types and ethnicities",
  };

  const bgDescriptions: Record<string, string> = {
    white_studio: "clean white studio with soft shadows",
    outdoor: "sunlit garden with golden hour lighting",
    lifestyle: "modern minimalist interior with natural light",
    parisian: "a sunlit Parisian balcony",
    concrete: "a minimalist concrete wall",
  };

  const model = modelDescriptions[modelPreset] || modelDescriptions.blonde_slim_natural;
  const bg = bgDescriptions[backgroundPreset] || bgDescriptions.white_studio;
  const details = metadata.details?.join(", ") || "fine stitching, quality fabric";

  return `Professional fashion product review video for e-commerce. ${model} wearing a ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. ${bg}. The model starts facing the camera showing the front of the garment, then slowly turns to show the side and back. Camera performs a smooth dolly-in to show fabric texture and details: ${details}, then pulls back to full body. Soft diffused studio lighting, flattering the ${metadata.color} fabric. No text overlays. No voiceover. Clean e-commerce video aesthetic like Insider Store or Zara. Duration: 8 seconds.`;
}

export async function generateVideo(
  metadata: DetectedMetadata,
  modelPreset: string,
  backgroundPreset: string,
  aspectRatio: string = "9:16"
): Promise<{ operation_name: string }> {
  const prompt = buildVideoPrompt(metadata, modelPreset, backgroundPreset);

  const { data, error } = await supabase.functions.invoke('generate-video', {
    body: { action: 'generate', prompt, aspect_ratio: aspectRatio },
  });

  if (error) throw new Error(error.message || 'Erro ao iniciar geração de vídeo');
  if (data?.error) {
    const message = data.detail ? `${data.error}: ${data.detail}` : data.error;
    throw new Error(message);
  }

  return { operation_name: data.operation_name };
}

export async function pollVideoStatus(
  operationName: string
): Promise<{ done: boolean; video_url?: string }> {
  const { data, error } = await supabase.functions.invoke('generate-video', {
    body: { action: 'poll', operation_name: operationName },
  });

  if (error) throw new Error(error.message || 'Erro ao verificar status do vídeo');
  if (data?.error) {
    const message = data.detail ? `${data.error}: ${data.detail}` : data.error;
    throw new Error(message);
  }

  return { done: data.done, video_url: data.video_url };
}
