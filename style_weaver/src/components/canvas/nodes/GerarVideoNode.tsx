import React, { useState, useRef } from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import SelectPill from '../controls/SelectPill';
import GenerateButton from '../controls/GenerateButton';
import ImageLightbox from '../ImageLightbox';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { startVideoGeneration, pollVideo, aspectRatioToApi, extractVideoFrames, analyzeMotion, type MotionAnalysis } from '@/services/canvasAI';
import { toast } from 'sonner';

const modelos = ['Veo 3.1'];
const modelMap: Record<string, string> = {
  'Veo 3.1': 'veo-3.1-generate-preview',
};
const proporcoes = ['9:16 Reels', '16:9 YouTube', '1:1'];
const duracoes = ['8s', '12s', '16s'];
const intensidades = ['Estático', 'Suave', 'Dinâmico', 'Dando uma volta'];
const velocidadesCamera = ['Muito lenta', 'Lenta', 'Normal', 'Rápida'];
const angulosCamera = ['Frontal', '3/4 Lateral', 'Perfil', 'Close-up Rosto', 'Close-up Produto', 'De baixo (Low Angle)', 'De cima (High Angle)', 'Over the shoulder', 'Full body', 'Plano americano'];
const movimentosCamera = ['Fixa (tripé)', 'Dolly in', 'Dolly out', 'Tracking lateral', 'Órbita', 'Tilt up', 'Tilt down', 'Zoom lento', 'Steadicam seguindo'];

const presetsCameraNames = ['Personalizado', 'Editorial', 'Passarela', 'Lookbook', 'Close-up Detalhes', 'Vitrine 360°', 'Street Style', 'Campanha Luxo'];

interface CameraPreset {
  intensidade: string;
  anguloCamera: string;
  movCamera: string;
  velCamera: string;
}

const presetsCamera: Record<string, CameraPreset> = {
  'Editorial': { intensidade: 'Suave', anguloCamera: '3/4 Lateral', movCamera: 'Dolly in', velCamera: 'Lenta' },
  'Passarela': { intensidade: 'Dinâmico', anguloCamera: 'Full body', movCamera: 'Tracking lateral', velCamera: 'Normal' },
  'Lookbook': { intensidade: 'Estático', anguloCamera: 'Frontal', movCamera: 'Fixa (tripé)', velCamera: 'Muito lenta' },
  'Close-up Detalhes': { intensidade: 'Estático', anguloCamera: 'Close-up Produto', movCamera: 'Zoom lento', velCamera: 'Muito lenta' },
  'Vitrine 360°': { intensidade: 'Dando uma volta', anguloCamera: 'Full body', movCamera: 'Fixa (tripé)', velCamera: 'Lenta' },
  'Street Style': { intensidade: 'Dinâmico', anguloCamera: 'Plano americano', movCamera: 'Steadicam seguindo', velCamera: 'Normal' },
  'Campanha Luxo': { intensidade: 'Suave', anguloCamera: 'De baixo (Low Angle)', movCamera: 'Dolly out', velCamera: 'Muito lenta' },
};

const creditCosts: Record<string, number> = { '8s': 80, '12s': 120, '16s': 160 };

const intensityPromptMap: Record<string, string> = {
  'Estático': 'The model stands perfectly still in a fixed pose. Zero body movement. Static portrait fashion photograph come to life with only subtle breathing.',
  'Suave': 'The model makes very gentle, subtle movements — slight head tilt, gentle hand gesture, soft weight shift. Elegant, minimal motion.',
  'Dinâmico': 'The model walks confidently toward or past the camera with natural stride and flowing movement. Dynamic energy, editorial fashion runway feel.',
  'Dando uma volta': 'The model rotates slowly in place, turning 360 degrees on the SAME axis — she spins on her feet WITHOUT walking or moving away from the center spot. She stays in the exact same position in the studio while turning to show all angles of the outfit. The head and body rotate together naturally as a single unit.',
};

const cameraSpeedMap: Record<string, string> = {
  'Muito lenta': 'Camera moves extremely slowly, almost imperceptibly.',
  'Lenta': 'Camera moves slowly and smoothly with grace.',
  'Normal': 'Camera moves at a natural, moderate pace.',
  'Rápida': 'Camera moves with energy and speed, dynamic cinematic feel.',
};

const cameraAngleMap: Record<string, string> = {
  'Frontal': 'Shot from directly in front of the model, eye-level, facing the camera.',
  '3/4 Lateral': 'Shot from a 3/4 angle, slightly to the side, classic fashion editorial angle.',
  'Perfil': 'Shot from the side profile, showing the silhouette of the model and garment.',
  'Close-up Rosto': 'Tight close-up on the model\'s face, showing makeup, expression and skin detail.',
  'Close-up Produto': 'Tight close-up focused on the garment details — fabric texture, stitching, buttons, zippers.',
  'De baixo (Low Angle)': 'Low angle shot looking up at the model, creating a powerful, towering presence.',
  'De cima (High Angle)': 'High angle shot looking down, showing the full outfit from above.',
  'Over the shoulder': 'Over-the-shoulder perspective, intimate and editorial.',
  'Full body': 'Wide full-body shot showing the entire model from head to toe with the complete outfit.',
  'Plano americano': 'American shot — framed from mid-thigh up, classic cinema framing.',
};

const cameraMovementMap: Record<string, string> = {
  'Fixa (tripé)': 'Camera is completely locked on a tripod, no movement at all.',
  'Dolly in': 'Camera smoothly pushes in toward the model, getting closer.',
  'Dolly out': 'Camera smoothly pulls back away from the model, revealing more of the scene.',
  'Tracking lateral': 'Camera moves laterally, tracking sideways past the model.',
  'Órbita': 'Camera orbits slowly around the model in a circular arc.',
  'Tilt up': 'Camera tilts upward from feet to head, revealing the full outfit.',
  'Tilt down': 'Camera tilts downward from head to feet, revealing the full outfit.',
  'Zoom lento': 'Slow optical zoom, gradually tightening the frame on the subject.',
  'Steadicam seguindo': 'Smooth steadicam following the model\'s movement from behind or alongside.',
};

async function imageUrlToBase64(url: string): Promise<string | undefined> {
  if (url.startsWith('data:')) return url.split(',')[1];
  try {
    const resp = await fetch(url);
    const blob = await resp.blob();
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  } catch (e) {
    console.warn('Could not convert image to base64:', e);
    return undefined;
  }
}

const GerarVideoNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const credits = useCanvasStore((s) => s.credits);
  const deductCredits = useCanvasStore((s) => s.deductCredits);
  const addGeneratedImage = useCanvasStore((s) => s.addGeneratedImage);
  const generatedImages = useCanvasStore((s) => s.generatedImages);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'start' | 'end'>('start');
  const [analyzingMotion, setAnalyzingMotion] = useState(false);
  const refVideoInputRef = useRef<HTMLInputElement>(null);

  const modelo = (data.modelo as string) || 'Veo 3.1';
  const proporcao = (data.proporcao as string) || '9:16 Reels';
  const duracao = (data.duracao as string) || '8s';
  const intensidade = (data.intensidade as string) || 'Suave';
  const velCamera = (data.velCamera as string) || 'Normal';
  const anguloCamera = (data.anguloCamera as string) || 'Frontal';
  const movCamera = (data.movCamera as string) || 'Fixa (tripé)';
  const presetCamera = (data.presetCamera as string) || 'Personalizado';
  const loading = data.loading as boolean || false;
  const progress = (data.progress as number) || 0;
  const videoUrl = data.videoUrl as string | undefined;
  const statusText = (data.statusText as string) || '';
  const comVoz = (data.comVoz as boolean) || false;
  const narracaoText = (data.narracaoText as string) || '';
  const selectedImageUrl = data.selectedImageUrl as string | undefined;
  const endFrameUrl = data.endFrameUrl as string | undefined;
  const descPersonagem = (data.descPersonagem as string) || '';
  const motionRef = (data.motionRef as string) || '';
  const refVideoName = (data.refVideoName as string) || '';
  const refCameraInfo = (data.refCameraInfo as Record<string, string>) || {};

  const cost = creditCosts[duracao] || 80;

  const editarData = useCanvasStore.getState().getNodeData('editar-imagem');
  const gerarData = useCanvasStore.getState().getNodeData('gerar-imagem');
  const roteiroData = useCanvasStore.getState().getNodeData('gerar-roteiro');
  const cenaData = useCanvasStore.getState().getNodeData('cena');
  const avatarData = useCanvasStore.getState().getNodeData('avatar');
  const produtoData = useCanvasStore.getState().getNodeData('produto');

  const availableImages = generatedImages.filter((g) => g.type === 'image');

  const editOutputUrl = editarData.outputUrl as string | undefined;
  const originalUrl = gerarData.resultUrl as string | undefined;
  const imageForVideo = selectedImageUrl || editOutputUrl || originalUrl;
  const hasImage = !!imageForVideo;
  const prompt = (cenaData.editedPrompt as string) || (roteiroData.generatedPrompt as string) || '';
  const canGenerate = (hasImage || !!prompt) && !loading;

  const handleSelectImage = (url: string) => {
    if (pickerTarget === 'end') {
      setNodeData(id, 'endFrameUrl', url);
      toast.success('Frame final selecionado');
    } else {
      setNodeData(id, 'selectedImageUrl', url);
      toast.success('Frame inicial selecionado');
    }
    setShowImagePicker(false);
  };

  const openPicker = (target: 'start' | 'end') => {
    setPickerTarget(target);
    setShowImagePicker(true);
  };

  const handleRefVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      toast.error('Selecione um arquivo de vídeo');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Vídeo muito grande (máx 50MB)');
      return;
    }

    setAnalyzingMotion(true);
    setNodeData(id, 'refVideoName', file.name);
    setNodeData(id, 'motionRef', '');
    toast.info('Extraindo frames e analisando movimentos...');

    try {
      const frames = await extractVideoFrames(file, 6);
      const result = await analyzeMotion(frames);
      setNodeData(id, 'motionRef', result.motion_description);
      setNodeData(id, 'refCameraInfo', result.camera_info);
      toast.success('Movimentos e câmera analisados!');
    } catch (err) {
      toast.error(`Erro: ${err instanceof Error ? err.message : 'Falha na análise'}`);
      setNodeData(id, 'refVideoName', '');
    } finally {
      setAnalyzingMotion(false);
      if (refVideoInputRef.current) refVideoInputRef.current.value = '';
    }
  };

  const handleGenerate = async () => {
    if (!prompt && !hasImage) {
      toast.error('Gere um roteiro ou imagem primeiro');
      return;
    }
    if (credits < cost) {
      toast.error('Créditos insuficientes');
      return;
    }

    setNodeData(id, 'loading', true);
    setNodeData(id, 'progress', 5);
    setNodeData(id, 'videoUrl', undefined);
    setNodeData(id, 'statusText', 'Iniciando geração...');
    deductCredits(cost);

    try {
      const metadata = produtoData.metadata;
      const productInfo = metadata
        ? `PRODUCT DETAILS: This is a ${metadata.type} in ${metadata.color} color, made of ${metadata.fabric_hint}. Key design elements: ${metadata.details?.join(', ') || 'none specified'}. The garment must appear EXACTLY as described — same color, same fabric texture, same stitching and design details.`
        : '';

      const avatarInfo = descPersonagem
        ? `MODEL APPEARANCE: ${descPersonagem}. The model must look IDENTICAL throughout the entire video — same face shape, same skin tone, same hair color and style, same body type.`
        : `MODEL APPEARANCE: ${avatarData.bodyType || 'Slim'} body, ${avatarData.skinTone || 'Clara'} skin, ${avatarData.hairColor || 'Loira'} ${avatarData.hairStyle || 'Liso longo'} hair. ${avatarData.special !== 'Nenhuma' ? avatarData.special : ''}. The model must look IDENTICAL throughout the entire video.`;

      // If motion reference exists, use it instead of preset movement
      const movementInstructions = motionRef
        ? `REFERENCE MOTION (replicate these EXACT movements): ${motionRef}`
        : intensityPromptMap[intensidade] || intensityPromptMap['Suave'];

      let videoPrompt = prompt
        ? `Cinematic continuous single-take fashion film: ${prompt}`
        : `Cinematic continuous single-take fashion film showing a model wearing the garment.`;

      videoPrompt += `\n\nMOVEMENT: ${movementInstructions}`;

      if (motionRef && Object.keys(refCameraInfo).length > 0) {
        // Use camera from reference video analysis
        videoPrompt += `\n\nCAMERA FROM REFERENCE VIDEO:`;
        if (refCameraInfo.angle) videoPrompt += `\nAngle: ${refCameraInfo.angle}`;
        if (refCameraInfo.movement) videoPrompt += `\nMovement: ${refCameraInfo.movement}`;
        if (refCameraInfo.speed) videoPrompt += `\nSpeed: ${refCameraInfo.speed}`;
        if (refCameraInfo.distance_change) videoPrompt += `\nDistance change: ${refCameraInfo.distance_change}`;
        videoPrompt += `\nReplicate the EXACT same camera work as the reference video.`;
      } else {
        videoPrompt += `\n\nCAMERA ANGLE: ${cameraAngleMap[anguloCamera] || 'Frontal shot.'}`;
        videoPrompt += `\n\nCAMERA MOVEMENT: ${cameraMovementMap[movCamera] || 'Fixed camera.'} ${cameraSpeedMap[velCamera] || ''}`;
      }
      videoPrompt += `\n\n${productInfo}\n${avatarInfo}`;
      videoPrompt += `\n\nVISUAL FIDELITY: The garment must be EXACTLY the same as in the reference image — identical color, pattern, fabric texture, fit, and all design details. The model's face, skin, hair, and body must remain perfectly consistent throughout every frame. Continuous camera shot — no cuts, no transitions. Natural lighting, shallow depth of field, fashion editorial quality.`;

      if (comVoz && narracaoText) {
        videoPrompt += `\n\nVOICE-OVER: Include a female voice narrating in Brazilian Portuguese (PT-BR) with clear, warm, professional tone: "${narracaoText}"`;
      } else {
        videoPrompt += '\n\nAUDIO: SILENT fashion film. No voice, no narration, no dialogue. Only ambient sounds and subtle background music.';
      }

      setNodeData(id, 'progress', 10);
      setNodeData(id, 'statusText', `Enviando para ${modelo}...`);

      const imageBase64 = imageForVideo ? await imageUrlToBase64(imageForVideo) : undefined;
      const endFrameBase64 = endFrameUrl ? await imageUrlToBase64(endFrameUrl) : undefined;

      const { operation_name } = await startVideoGeneration({
        prompt: videoPrompt,
        aspectRatio: aspectRatioToApi(proporcao),
        modelId: modelMap[modelo] || 'veo-3.1-generate-preview',
        imageBase64,
        endFrameBase64,
      });

      setNodeData(id, 'progress', 20);
      setNodeData(id, 'statusText', 'Processando fashion film...');

      const maxAttempts = 30;
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise((r) => setTimeout(r, 10000));
        const progressVal = Math.min(20 + Math.round((i / maxAttempts) * 70), 90);
        setNodeData(id, 'progress', progressVal);
        setNodeData(id, 'statusText', `Renderizando... ${progressVal}%`);

        const result = await pollVideo(operation_name);
        if (result.done && result.video_url) {
          setNodeData(id, 'progress', 100);
          setNodeData(id, 'videoUrl', result.video_url);
          setNodeData(id, 'statusText', 'Fashion film pronto!');
          setNodeData(id, 'loading', false);
          addGeneratedImage({
            id: Math.random().toString(36).substring(2, 10),
            url: result.video_url,
            productName: produtoData.productName || 'Fashion film',
            type: 'video',
            createdAt: new Date().toISOString(),
          });
          toast.success('Fashion film gerado! 🎬');
          return;
        }
        if (result.done && !result.video_url) throw new Error('Vídeo gerado mas sem URL');
      }
      throw new Error('Timeout: vídeo demorou demais');
    } catch (err) {
      toast.error(`Erro: ${err instanceof Error ? err.message : 'Falha'}`);
      setNodeData(id, 'statusText', 'Erro na geração');
      setNodeData(id, 'progress', 0);
    } finally {
      setNodeData(id, 'loading', false);
    }
  };

  const FrameThumb = ({ url, label, onClear }: { url?: string; label: string; onClear: () => void }) => (
    <div className="flex-1">
      <p className="text-[8px] text-[#666] mb-0.5">{label}</p>
      {url ? (
        <div className="relative group">
          <img
            src={url}
            alt={label}
            className="h-[36px] w-full rounded object-cover border border-[var(--canvas-accent)]/30 cursor-pointer"
            onClick={() => { setLightboxSrc(url); setLightboxOpen(true); }}
          />
          <button onClick={onClear} className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 text-[7px] text-white leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">×</button>
        </div>
      ) : (
        <div className="h-[36px] w-full rounded border border-dashed border-[#3a3d4a] flex items-center justify-center text-[8px] text-[#555]">—</div>
      )}
    </div>
  );

  return (
    <>
      <NodeShell icon="🎥" iconBg="#1a2a2a" title="Gerar Vídeo" isGenerating={loading} width={220}>
        <PortHandle type="target" position={Position.Left} id="in-imagem" tooltip="Entrada: Imagem editada" style={{ top: '30%' }} />
        <PortHandle type="target" position={Position.Left} id="in-cena" tooltip="Entrada: Cena / Roteiro" style={{ top: '70%' }} />

        {/* Frame inicial + final */}
        <p className="text-[9px] font-semibold text-[#aaa] mb-1">🖼️ Frames de referência</p>
        <div className="flex gap-1 mb-1">
          <FrameThumb url={imageForVideo} label="Frame inicial" onClear={() => setNodeData(id, 'selectedImageUrl', undefined)} />
          <FrameThumb url={endFrameUrl} label="Frame final" onClear={() => setNodeData(id, 'endFrameUrl', undefined)} />
        </div>

        <div className="flex gap-1 mb-2">
          <button
            onClick={() => openPicker('start')}
            className="flex-1 rounded border border-[#3a3d4a] py-0.5 text-[8px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors"
          >
            📂 Inicial
          </button>
          <button
            onClick={() => openPicker('end')}
            className="flex-1 rounded border border-[#3a3d4a] py-0.5 text-[8px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors"
          >
            📂 Final
          </button>
        </div>

        {/* Reference video for motion */}
        <div className="mb-2">
          <p className="text-[9px] font-semibold text-[#aaa] mb-1">🎭 Vídeo de referência (copiar movimentos)</p>
          <input
            ref={refVideoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleRefVideoUpload}
          />
          {refVideoName ? (
            <div className="rounded border border-[var(--canvas-accent)]/30 bg-[#23263a] px-2 py-1">
              <div className="flex items-center justify-between">
                <span className="text-[8px] text-[var(--canvas-accent)] truncate max-w-[140px]">🎬 {refVideoName}</span>
                <button
                  onClick={() => { setNodeData(id, 'motionRef', ''); setNodeData(id, 'refVideoName', ''); }}
                  className="text-[8px] text-red-400 hover:text-red-300"
                >✕</button>
              </div>
              {analyzingMotion && (
                <div className="mt-1 flex items-center gap-1 text-[8px] text-[var(--canvas-accent)]">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--canvas-accent)] animate-pulse" />
                  Analisando movimentos...
                </div>
              )}
              {motionRef && !analyzingMotion && (
                <div className="mt-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-[7px] text-[var(--canvas-accent)]">✓ Movimentos analisados</p>
                    <button
                      onClick={() => setNodeData(id, 'showMotionEdit', !data.showMotionEdit)}
                      className="text-[7px] text-[#888] hover:text-[var(--canvas-accent)] transition-colors"
                    >
                      {data.showMotionEdit ? '▲ Fechar' : '✏️ Ver/Editar'}
                    </button>
                  </div>
                  {data.showMotionEdit && (
                    <textarea
                      value={motionRef}
                      onChange={(e) => setNodeData(id, 'motionRef', e.target.value)}
                      className="w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1 text-[9px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
                      rows={4}
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => refVideoInputRef.current?.click()}
              disabled={analyzingMotion || loading}
              className="w-full rounded border border-dashed border-[#3a3d4a] py-2 text-[9px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors disabled:opacity-40"
            >
              📤 Subir vídeo de referência
            </button>
          )}
        </div>

        {/* Image picker grid */}
        {showImagePicker && (
          <div className="mb-2 max-h-[120px] overflow-y-auto rounded border border-[#2a2d3a] bg-[#1a1d27] p-1">
            <p className="text-[8px] text-[var(--canvas-accent)] mb-1 font-bold">
              Selecionando: {pickerTarget === 'start' ? 'Frame inicial' : 'Frame final'}
            </p>
            {availableImages.length === 0 ? (
              <p className="py-2 text-center text-[9px] text-[#555]">Nenhuma imagem gerada ainda</p>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {availableImages.map((img) => (
                  <div
                    key={img.id}
                    className="group relative h-12 cursor-pointer overflow-hidden rounded border border-[#2a2d3a] hover:border-[var(--canvas-accent)] transition-colors"
                    onClick={() => handleSelectImage(img.url)}
                  >
                    {img.url.startsWith('data:') ? (
                      <img src={img.url} alt={img.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#23263a] text-[8px] text-[var(--canvas-accent)]">✓</div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-0.5 py-px text-[7px] text-white truncate">
                      {img.productName}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setShowImagePicker(false)} className="mt-1 w-full text-[8px] text-[#666] hover:text-[var(--canvas-accent)]">▲ Fechar</button>
          </div>
        )}

        {/* Base settings always visible */}
        <div className="space-y-1">
          <SelectPill label="Modelo" value={modelo} options={modelos} onChange={(v) => setNodeData(id, 'modelo', v)} />
          <SelectPill label="Proporção" value={proporcao} options={proporcoes} onChange={(v) => setNodeData(id, 'proporcao', v)} />
          <SelectPill label="Duração" value={duracao} options={duracoes} onChange={(v) => setNodeData(id, 'duracao', v)} />
        </div>

        {/* Movement & Camera — disabled when motion ref is active */}
        {motionRef ? (
          <div className="mt-2 rounded bg-[var(--canvas-accent)]/10 border border-[var(--canvas-accent)]/30 px-2 py-1.5">
            <p className="text-[9px] font-semibold text-[var(--canvas-accent)] mb-0.5">🎭 Modo referência de vídeo ativo</p>
            <p className="text-[8px] text-[#999] mb-1">Movimento e câmera copiados do vídeo de referência.</p>
            {Object.keys(refCameraInfo).length > 0 && (
              <div className="space-y-0.5 text-[8px]">
                <p className="text-[9px] font-semibold text-[#bbb]">📹 Câmera detectada:</p>
                {refCameraInfo.angle && <p className="text-[#aaa]">Ângulo: <span className="text-[var(--canvas-accent)]">{refCameraInfo.angle}</span></p>}
                {refCameraInfo.movement && <p className="text-[#aaa]">Movimento: <span className="text-[var(--canvas-accent)]">{refCameraInfo.movement}</span></p>}
                {refCameraInfo.speed && <p className="text-[#aaa]">Velocidade: <span className="text-[var(--canvas-accent)]">{refCameraInfo.speed}</span></p>}
                {refCameraInfo.distance_change && <p className="text-[#aaa]">Distância: <span className="text-[var(--canvas-accent)]">{refCameraInfo.distance_change}</span></p>}
              </div>
            )}
            <p className="text-[7px] text-[#666] mt-1">Remova o vídeo para usar presets manuais.</p>
          </div>
        ) : (
          <>
            <SelectPill label="Movimento" value={intensidade} options={intensidades} onChange={(v) => setNodeData(id, 'intensidade', v)} />

            {/* Camera controls */}
            <p className="mt-2 text-[9px] font-semibold text-[#aaa]">🎬 Câmera</p>
            <SelectPill
              label="🎯 Preset"
              value={presetCamera}
              options={presetsCameraNames}
              onChange={(v) => {
                setNodeData(id, 'presetCamera', v);
                const p = presetsCamera[v];
                if (p) {
                  setNodeData(id, 'intensidade', p.intensidade);
                  setNodeData(id, 'anguloCamera', p.anguloCamera);
                  setNodeData(id, 'movCamera', p.movCamera);
                  setNodeData(id, 'velCamera', p.velCamera);
                }
              }}
            />
            <div className="mt-1 space-y-1">
              <SelectPill label="Ângulo" value={anguloCamera} options={angulosCamera} onChange={(v) => { setNodeData(id, 'anguloCamera', v); setNodeData(id, 'presetCamera', 'Personalizado'); }} />
              <SelectPill label="Mov. câmera" value={movCamera} options={movimentosCamera} onChange={(v) => { setNodeData(id, 'movCamera', v); setNodeData(id, 'presetCamera', 'Personalizado'); }} />
              <SelectPill label="Velocidade" value={velCamera} options={velocidadesCamera} onChange={(v) => { setNodeData(id, 'velCamera', v); setNodeData(id, 'presetCamera', 'Personalizado'); }} />
            </div>

            {/* Movement hint */}
            <div className="mt-1 rounded bg-[#23263a] px-2 py-0.5 text-[8px] text-[#666]">
              {intensidade === 'Estático' && '📷 Sem movimento — pose fixa'}
              {intensidade === 'Suave' && '🌊 Movimentos sutis e elegantes'}
              {intensidade === 'Dinâmico' && '🚶‍♀️ Caminhada confiante + steadicam'}
              {intensidade === 'Dando uma volta' && '🔄 Gira 360° no mesmo lugar — sem sair do estúdio'}
            </div>
          </>
        )}

        {/* Character description */}
        <div className="mt-2">
          <p className="text-[9px] font-semibold text-[#aaa] mb-0.5">👤 Desc. do personagem</p>
          <textarea
            value={descPersonagem}
            onChange={(e) => setNodeData(id, 'descPersonagem', e.target.value)}
            placeholder="Ex: Mulher ruiva, pele com vitiligo, corpo plus size..."
            className="w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1 text-[10px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
            rows={2}
          />
        </div>

        {/* Voice toggle */}
        <div className="mt-2">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-semibold text-[#aaa]">🎙️ Voz (PT-BR)</p>
            <button
              onClick={() => setNodeData(id, 'comVoz', !comVoz)}
              className={`rounded-full px-2 py-0.5 text-[8px] font-bold transition-colors ${
                comVoz ? 'bg-[var(--canvas-accent)] text-black' : 'bg-[#23263a] text-[#666] border border-[#3a3d4a]'
              }`}
            >
              {comVoz ? 'ON' : 'OFF'}
            </button>
          </div>
          {comVoz && (
            <textarea
              value={narracaoText}
              onChange={(e) => setNodeData(id, 'narracaoText', e.target.value)}
              placeholder="Texto da narração em português..."
              className="mt-1 w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1 text-[10px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
              rows={2}
            />
          )}
        </div>

        <div className="mt-2 rounded-md bg-[#23263a] px-2 py-1 text-[9px] text-[#888]">
          <div className="flex justify-between">
            <span>{comVoz ? '🎙️ Com voz' : '🎬 Silencioso'}</span>
            <span className="text-[var(--canvas-accent)]">{cost} créd.</span>
          </div>
        </div>

        {loading && (
          <>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#23263a]">
              <div className="h-full rounded-full bg-[var(--canvas-accent)] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] text-[var(--canvas-accent)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--canvas-accent)] animate-pulse" />
              {statusText}
            </div>
          </>
        )}

        {videoUrl && !loading && (
          <div className="mt-2 overflow-hidden rounded-lg border border-[#2a2d3a]">
            <video src={videoUrl} autoPlay loop muted={!comVoz} playsInline className="h-[80px] w-full object-cover" />
          </div>
        )}

        <GenerateButton label="⚡ Gerar Fashion Film" loading={loading} disabled={!canGenerate} onClick={handleGenerate} />

        {videoUrl && !loading && (
          <div className="mt-1 flex gap-1">
            <button onClick={() => setNodeData(id, 'videoUrl', undefined)} className="flex-1 rounded-md border border-[#2a2d3a] px-2 py-1 text-[9px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors">
              🔄 Regerar
            </button>
            <button onClick={() => { const a = document.createElement('a'); a.href = videoUrl; a.download = 'fashion-film.mp4'; a.click(); }} className="flex-1 rounded-md border border-[#2a2d3a] px-2 py-1 text-[9px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors">
              ⬇ Baixar
            </button>
          </div>
        )}

        <div className="mt-1 text-right text-[9px] text-[#555]">Uso ilimitado ∞</div>
      </NodeShell>

      {lightboxOpen && lightboxSrc && (
        <ImageLightbox src={lightboxSrc} alt="Frame preview" onClose={() => setLightboxOpen(false)} />
      )}
    </>
  );
};

export default GerarVideoNode;
