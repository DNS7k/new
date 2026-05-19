import React, { useState } from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import SelectPill from '../controls/SelectPill';
import TagRow from '../controls/TagRow';
import GenerateButton from '../controls/GenerateButton';
import ImageLightbox from '../ImageLightbox';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { generateImage, buildAvatarDesc, envToPreset } from '@/services/canvasAI';
import { toast } from 'sonner';

const allTags = ['Roupa', 'UGC', 'Vestindo', 'No espelho', 'Tecido', 'Combinando look'];
const estilos = ['UGC', 'Editorial', 'Lifestyle'];
const acoes = ['Vestindo', 'No espelho', 'Tecido', 'Dando volta', 'Calmento'];
const cameras = ['Câmera', 'Selfie', 'Distante'];

const GerarImagemNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const credits = useCanvasStore((s) => s.credits);
  const deductCredits = useCanvasStore((s) => s.deductCredits);
  const addGeneratedImage = useCanvasStore((s) => s.addGeneratedImage);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeTags = (data.tags as string[]) || ['Roupa', 'Vestindo'];
  const estilo = (data.estilo as string) || 'UGC';
  const acao = (data.acao as string) || 'Vestindo';
  const camera = (data.camera as string) || 'Câmera';
  const loading = data.loading as boolean || false;
  const progress = (data.progress as number) || 0;
  const resultUrl = data.resultUrl as string | undefined;
  const freeRemaining = (data.freeRemaining as number) ?? 5;

  const toggleTag = (tag: string) => {
    const next = activeTags.includes(tag)
      ? activeTags.filter((t: string) => t !== tag)
      : [...activeTags, tag];
    setNodeData(id, 'tags', next);
  };

  const produtoData = useCanvasStore.getState().getNodeData('produto');
  const avatarData = useCanvasStore.getState().getNodeData('avatar');
  const ambienteData = useCanvasStore.getState().getNodeData('ambiente');

  const metadata = produtoData.metadata;
  const produtoFile = produtoData.file as File | undefined;
  const canGenerate = !!metadata && !loading;

  const handleGenerate = async () => {
    if (!metadata) {
      toast.error('Faça upload de um produto primeiro');
      return;
    }
    if (credits < 5 && freeRemaining <= 0) {
      toast.error('Créditos insuficientes');
      return;
    }

    setNodeData(id, 'loading', true);
    setNodeData(id, 'progress', 10);
    setNodeData(id, 'resultUrl', undefined);

    try {
      const environment = (ambienteData.environment as string) || 'studio';
      const customEnvironment = environment === 'custom' ? ((ambienteData.customEnv as string) || '') : '';

      setNodeData(id, 'progress', 30);

      const result = await generateImage({
        type: 'image_studio',
        metadata,
        avatarDesc: buildAvatarDesc(avatarData),
        backgroundPreset: envToPreset(environment),
        customEnvironment,
        file: produtoFile,
      });

      setNodeData(id, 'progress', 100);

      if (freeRemaining > 0) {
        setNodeData(id, 'freeRemaining', freeRemaining - 1);
      } else {
        deductCredits(5);
      }

      const imageUrl = result.image_url;
      setNodeData(id, 'resultUrl', imageUrl || 'generated');

      if (imageUrl) {
        addGeneratedImage({
          id: Math.random().toString(36).substring(2, 10),
          url: imageUrl,
          productName: produtoData.productName || metadata.type,
          type: 'image',
          createdAt: new Date().toISOString(),
        });
      }

      toast.success('Imagem gerada com sucesso! 🖼️');
    } catch (err) {
      toast.error(`Erro: ${err instanceof Error ? err.message : 'Falha na geração'}`);
      setNodeData(id, 'progress', 0);
    } finally {
      setNodeData(id, 'loading', false);
    }
  };

  const isImageViewable = resultUrl && resultUrl.startsWith('data:');

  return (
    <>
      <NodeShell icon="🖼️" iconBg="#1a2a3a" title="Gerar Imagem" isGenerating={loading} width={210}>
        <PortHandle type="target" position={Position.Left} id="in-avatar" tooltip="Entrada: Avatar" style={{ top: '25%' }} />
        <PortHandle type="target" position={Position.Left} id="in-produto" tooltip="Entrada: Produto" style={{ top: '50%' }} />
        <PortHandle type="target" position={Position.Left} id="in-ambiente" tooltip="Entrada: Ambiente" style={{ top: '75%' }} />
        <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Editar Imagem" />

        <TagRow tags={allTags} activeTags={activeTags} onToggle={toggleTag} />

        <div className="mt-2 space-y-1">
          <SelectPill label="Estilo" value={estilo} options={estilos} onChange={(v) => setNodeData(id, 'estilo', v)} />
          <SelectPill label="Ação" value={acao} options={acoes} onChange={(v) => setNodeData(id, 'acao', v)} />
          <SelectPill label="Câmera" value={camera} options={cameras} onChange={(v) => setNodeData(id, 'camera', v)} />
        </div>

        {!metadata && (
          <p className="mt-2 text-[9px] text-yellow-500">⚠ Conecte um Produto analisado</p>
        )}

        {loading && (
          <>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#23263a]">
              <div className="h-full rounded-full bg-[var(--canvas-accent)] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] text-[var(--canvas-accent)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--canvas-accent)] animate-pulse" />
              Gerando... {progress}%
            </div>
          </>
        )}

        {resultUrl && !loading && (
          isImageViewable ? (
            <div className="mt-2 group relative cursor-pointer" onClick={() => setLightboxOpen(true)}>
              <img src={resultUrl} alt="Gerada" className="h-[100px] w-full rounded-lg object-cover border border-[#2a2d3a]" />
              <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs font-bold text-white">🔍 Ver imagem</span>
              </div>
            </div>
          ) : (
            <div className="mt-2 flex h-[50px] items-center justify-center rounded-lg bg-gradient-to-br from-[#2a3a2a] to-[#1a2a1a] text-[10px] font-semibold text-[var(--canvas-accent)]">
              ✓ Imagem gerada
            </div>
          )
        )}

        <GenerateButton
          label="⚡ Gerar imagem"
          loading={loading}
          disabled={!canGenerate}
          onClick={handleGenerate}
        />

        <p className="mt-1 text-[8px] text-[#555] text-center">💡 Para várias poses, use o nó Editar Imagem</p>

        <div className="mt-1 text-right text-[9px] text-[#555]">
          {freeRemaining > 0 ? (
            <span className="rounded bg-[#2a1525] px-1.5 py-0.5 text-[var(--canvas-accent)]">GRÁTIS {freeRemaining}/5</span>
          ) : (
            <span>5 créditos</span>
          )}
        </div>
      </NodeShell>

      {lightboxOpen && isImageViewable && (
        <ImageLightbox src={resultUrl!} alt="Imagem gerada" onClose={() => setLightboxOpen(false)} />
      )}
    </>
  );
};

export default GerarImagemNode;
