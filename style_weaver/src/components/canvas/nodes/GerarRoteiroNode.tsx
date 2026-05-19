import React from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import SelectPill from '../controls/SelectPill';
import TagRow from '../controls/TagRow';
import GenerateButton from '../controls/GenerateButton';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { generateScript } from '@/services/canvasAI';
import { toast } from 'sonner';

const tipos = ['Roupa', 'Acessório', 'Produto'];
const estilosScript = ['UGC', 'Blogueirinha', 'Especialista', 'Amigável', 'Vendedor', 'Storyteller', 'Depoimento', 'Rotina', 'Gancho', 'CTA'];
const acoes = ['Vestindo', 'No espelho', 'Tecido', 'Dando volta', 'Calmento', 'Combinando look'];
const cameras = ['Câmera', 'Selfie'];

const GerarRoteiroNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const deductCredits = useCanvasStore((s) => s.deductCredits);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);

  const tipo = (data.tipo as string) || 'Roupa';
  const estilo = (data.estilo as string) || 'UGC';
  const acao = (data.acao as string) || 'Vestindo';
  const camera = (data.camera as string) || 'Câmera';
  const loading = data.loading as boolean || false;
  const generatedPrompt = data.generatedPrompt as string || '';
  const dialogText = (data.dialogText as string) || '';
  const dialogEnabled = data.dialogEnabled as boolean || false;
  const styleTags = (data.styleTags as string[]) || ['UGC'];

  // Get product metadata
  const produtoData = useCanvasStore.getState().getNodeData('produto');
  const avatarData = useCanvasStore.getState().getNodeData('avatar');
  const ambienteData = useCanvasStore.getState().getNodeData('ambiente');
  const metadata = produtoData.metadata;
  const canGenerate = !!metadata && !loading;

  const handleGenerate = async () => {
    if (!metadata) {
      toast.error('Faça upload de um produto primeiro');
      return;
    }

    setNodeData(id, 'loading', true);
    deductCredits(1);

    try {
      const environment = (ambienteData.environment as string) || 'studio';
      const script = await generateScript({
        productName: produtoData.productName || metadata.type,
        metadata,
        tipo,
        estilo,
        acao,
        camera,
        styleTags,
        dialogText: dialogEnabled ? dialogText : undefined,
        customModelDesc: (avatarData.customDesc as string) || undefined,
        customEnvironment: environment === 'custom' ? ((ambienteData.customEnv as string) || undefined) : undefined,
      });

      setNodeData(id, 'generatedPrompt', script);
      toast.success('Roteiro gerado! 📝');
    } catch (err) {
      toast.error(`Erro: ${err instanceof Error ? err.message : 'Falha na geração'}`);
    } finally {
      setNodeData(id, 'loading', false);
    }
  };

  return (
    <NodeShell icon="📝" iconBg="#2a1a1a" title="Gerar Roteiro" width={200}>
      <PortHandle type="target" position={Position.Left} id="in" tooltip="Entrada: Produto" />
      <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Cena" />

      <div className="space-y-1">
        <SelectPill label="Tipo" value={tipo} options={tipos} onChange={(v) => setNodeData(id, 'tipo', v)} />
        <SelectPill label="Estilo" value={estilo} options={estilosScript} onChange={(v) => setNodeData(id, 'estilo', v)} />
        <SelectPill label="Ação" value={acao} options={acoes} onChange={(v) => setNodeData(id, 'acao', v)} />
        <SelectPill label="Câmera" value={camera} options={cameras} onChange={(v) => setNodeData(id, 'camera', v)} />
      </div>

      <div className="mt-2">
        <TagRow
          tags={['UGC', 'Vendedor', 'Depoimento', 'Gancho']}
          activeTags={styleTags}
          onToggle={(tag) => {
            const next = styleTags.includes(tag)
              ? styleTags.filter((t: string) => t !== tag)
              : [...styleTags, tag];
            setNodeData(id, 'styleTags', next);
          }}
        />
      </div>

      <div className="mt-2">
        <label className="flex items-center gap-1.5 text-[10px] text-[#888]">
          <input
            type="checkbox"
            checked={dialogEnabled}
            onChange={(e) => setNodeData(id, 'dialogEnabled', e.target.checked)}
            className="h-3 w-3 rounded border-[#3a3d4a] bg-[#23263a]"
          />
          Diálogo
        </label>
        {dialogEnabled && (
          <textarea
            value={dialogText}
            onChange={(e) => setNodeData(id, 'dialogText', e.target.value)}
            placeholder="ex: parece a shoppee mas paguei baratinho no tiktok"
            className="mt-1 w-full resize-none rounded border border-[#3a3d4a] bg-[#23263a] px-2 py-1 text-[10px] text-[#ccc] placeholder:text-[#555] focus:border-[var(--canvas-accent)] focus:outline-none"
            rows={2}
          />
        )}
      </div>

      {!metadata && (
        <p className="mt-2 text-[9px] text-yellow-500">⚠ Conecte um Produto analisado</p>
      )}

      {generatedPrompt && (
        <div className="mt-2 max-h-[60px] overflow-auto rounded border border-[#2a2d3a] bg-[#0f1117] p-2 text-[9px] leading-relaxed text-[#777]">
          {generatedPrompt}
        </div>
      )}

      <GenerateButton
        label="⚡ Gerar Prompt"
        loading={loading}
        disabled={!canGenerate}
        onClick={handleGenerate}
      />
      <div className="mt-1 text-right text-[9px] text-[#555]">1 crédito</div>
    </NodeShell>
  );
};

export default GerarRoteiroNode;
