import { supabase } from '@/integrations/supabase/client';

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

export interface GarmentMetadata {
  type: string;
  color: string;
  category: string;
  fabric_hint: string;
  details?: string[];
  style?: string;
}

/** Analyze a garment image and return metadata */
export async function analyzeGarment(file: File): Promise<GarmentMetadata> {
  const image_base64 = await fileToBase64(file);
  const { data, error } = await supabase.functions.invoke('analyze-garment', {
    body: { image_base64 },
  });
  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao analisar peça');
  }
  if (data?.error) throw new Error(data.error);
  return data.metadata;
}

/** Generate an image using AI */
export async function generateImage(params: {
  type: 'image_studio' | 'image_lifestyle' | 'image_detail' | 'video_review';
  metadata: GarmentMetadata;
  avatarDesc: string;
  backgroundPreset: string;
  customEnvironment?: string;
  file?: File;
}): Promise<{ image_url?: string; prompt: string }> {
  let image_base64: string | undefined;
  if (params.file) {
    image_base64 = await fileToBase64(params.file);
  }

  const { data, error } = await supabase.functions.invoke('generate-content', {
    body: {
      type: params.type,
      metadata: params.metadata,
      avatar_desc: params.avatarDesc,
      background_preset: params.backgroundPreset,
      custom_environment: params.customEnvironment,
      image_base64,
    },
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao gerar imagem');
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

/** Edit an image — one call per reference, or single call if no references */
export async function editImage(params: {
  action: string;
  imageBase64: string;
  metadata: GarmentMetadata;
  avatarDesc: string;
  backgroundPreset: string;
  referenceBase64List?: string[];
  extraDetails?: string;
}): Promise<{ image_url?: string; prompt: string }> {
  const { data, error } = await supabase.functions.invoke('generate-content', {
    body: {
      type: 'edit_image',
      metadata: params.metadata,
      avatar_desc: params.avatarDesc,
      background_preset: params.backgroundPreset,
      image_base64: params.imageBase64,
      edit_action: params.action,
      extra_details: params.extraDetails,
      reference_base64_list: params.referenceBase64List || [],
    },
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao editar imagem');
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

/** Generate a video script */
export async function generateScript(params: {
  productName: string;
  metadata: GarmentMetadata;
  tipo: string;
  estilo: string;
  acao: string;
  camera: string;
  styleTags: string[];
  dialogText?: string;
  customModelDesc?: string;
  customEnvironment?: string;
}): Promise<string> {
  const { data, error } = await supabase.functions.invoke('generate-script', {
    body: params,
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao gerar roteiro');
  }
  if (data?.error) throw new Error(data.error);
  return data.script;
}

/** Start video generation with Veo */
export async function startVideoGeneration(params: {
  prompt: string;
  aspectRatio: string;
  modelId?: string;
  imageBase64?: string;
  endFrameBase64?: string;
}): Promise<{ operation_name: string }> {
  const { data, error } = await supabase.functions.invoke('generate-video', {
    body: {
      action: 'generate',
      prompt: params.prompt,
      aspect_ratio: params.aspectRatio,
      model_id: params.modelId,
      image_base64: params.imageBase64,
      end_frame_base64: params.endFrameBase64,
    },
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao iniciar vídeo');
  }
  if (data?.error) {
    const msg = data.detail ? `${data.error}: ${data.detail}` : data.error;
    throw new Error(msg);
  }
  return { operation_name: data.operation_name };
}

/** Poll video generation status */
export async function pollVideo(operationName: string): Promise<{ done: boolean; video_url?: string }> {
  const { data, error } = await supabase.functions.invoke('generate-video', {
    body: { action: 'poll', operation_name: operationName },
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao verificar vídeo');
  }
  if (data?.error) {
    const msg = data.detail ? `${data.error}: ${data.detail}` : data.error;
    throw new Error(msg);
  }
  return { done: data.done, video_url: data.video_url };
}

/** Build avatar description from node data */
export function buildAvatarDesc(avatarData: Record<string, any>): string {
  const bodyType = (avatarData.bodyType as string) || 'Slim';
  const hairColor = (avatarData.hairColor as string) || 'Loira';
  const hairStyle = (avatarData.hairStyle as string) || 'Liso longo';
  const skinTone = (avatarData.skinTone as string) || 'Clara';
  const special = (avatarData.special as string) || 'Nenhuma';
  const age = (avatarData.age as string) || '23-28';
  const customDesc = (avatarData.customDesc as string) || '';

  const skinMap: Record<string, string> = {
    'Clara': 'light fair skin',
    'Média': 'medium warm skin tone',
    'Morena': 'olive tan skin',
    'Negra': 'deep dark brown skin',
    'Albina': 'albino very pale skin with light eyes',
  };

  const bodyMap: Record<string, string> = {
    'Slim': 'slim slender body',
    'Curvy': 'curvy voluptuous body',
    'Plus size': 'plus size full-figured body',
    'Atlética': 'athletic toned body',
    'Petite': 'petite small-framed body',
  };

  const hairColorMap: Record<string, string> = {
    'Loira': 'blonde',
    'Morena': 'dark brown',
    'Ruiva': 'natural red/ginger',
    'Negra': 'jet black',
    'Platinada': 'platinum white-blonde',
    'Rosa': 'pastel pink',
    'Grisalha': 'silver grey',
  };

  const hairStyleMap: Record<string, string> = {
    'Liso longo': 'long straight hair past shoulders',
    'Liso curto': 'short straight hair above shoulders',
    'Cacheado': 'curly bouncy hair',
    'Crespo': 'afro-textured natural hair',
    'Ondulado': 'wavy flowing hair',
    'Pixie': 'pixie short crop hair',
    'Bob': 'bob-length hair',
    'Trançado': 'braided hair',
  };

  const specialMap: Record<string, string> = {
    'Nenhuma': '',
    'Vitiligo': 'with visible vitiligo patches on skin',
    'Sardas': 'with natural freckles across nose and cheeks',
    'Tatuagens': 'with visible artistic tattoos',
    'Piercing': 'with subtle facial piercings',
    'Cicatrizes': 'with natural scars visible on skin',
    'Heterocromia': 'with heterochromia (two different colored eyes)',
  };

  const parts = [
    `an extremely photorealistic woman aged ${age}`,
    bodyMap[bodyType] || bodyType,
    `${skinMap[skinTone] || skinTone}`,
    `${hairColorMap[hairColor] || hairColor} ${hairStyleMap[hairStyle] || hairStyle}`,
  ];

  const specialText = specialMap[special];
  if (specialText) parts.push(specialText);
  if (customDesc) parts.push(customDesc);

  parts.push('ultra-realistic skin texture with pores and subtle imperfections, photographed with a Canon R5 85mm f/1.4 lens');

  return parts.join(', ');
}

/** Map canvas environment names to preset keys */
export function envToPreset(env: string): string {
  const map: Record<string, string> = {
    'studio': 'white_studio',
    'outdoor': 'outdoor',
    'apartment': 'lifestyle',
    'beach': 'beach',
    'custom': 'white_studio',
  };
  return map[env] || 'white_studio';
}

/** Map aspect ratio dropdown to API value */
export function aspectRatioToApi(prop: string): string {
  if (prop.includes('9:16')) return '9:16';
  if (prop.includes('16:9')) return '16:9';
  return '1:1';
}

/** Extract frames from a video file at evenly spaced intervals */
export async function extractVideoFrames(file: File, numFrames = 6): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = async () => {
      const duration = video.duration;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      
      // Use reasonable resolution for analysis
      const maxW = 512;
      const scale = Math.min(maxW / video.videoWidth, maxW / video.videoHeight);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);

      const frames: string[] = [];
      const times = Array.from({ length: numFrames }, (_, i) => (duration * i) / (numFrames - 1 || 1));

      for (const t of times) {
        await new Promise<void>((res) => {
          video.currentTime = t;
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            frames.push(canvas.toDataURL('image/jpeg', 0.7));
            res();
          };
        });
      }

      URL.revokeObjectURL(url);
      resolve(frames);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível carregar o vídeo'));
    };
  });
}

/** Analyze motion from video frames using AI */
export interface MotionAnalysis {
  motion_description: string;
  camera_info: {
    angle?: string;
    movement?: string;
    speed?: string;
    distance_change?: string;
  };
}

export async function analyzeMotion(framesBase64: string[]): Promise<MotionAnalysis> {
  const { data, error } = await supabase.functions.invoke('analyze-motion', {
    body: { frames_base64: framesBase64 },
  });

  if (error) {
    const msg = typeof data === 'object' && data?.error ? data.error : error.message;
    throw new Error(msg || 'Erro ao analisar movimento');
  }
  if (data?.error) throw new Error(data.error);
  return {
    motion_description: data.motion_description,
    camera_info: data.camera_info || {},
  };
}
