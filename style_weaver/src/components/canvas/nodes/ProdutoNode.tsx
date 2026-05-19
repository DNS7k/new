import React, { useCallback } from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { analyzeGarment } from '@/services/canvasAI';
import { toast } from 'sonner';

const ProdutoNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const preview = data.preview as string | undefined;
  const productName = data.productName as string || '';
  const analyzing = data.analyzing as boolean || false;
  const analyzed = !!data.metadata;

  const processFile = useCallback(
    async (f: File) => {
      setNodeData(id, 'file', f);
      setNodeData(id, 'preview', URL.createObjectURL(f));
      setNodeData(id, 'productName', f.name.replace(/\.[^/.]+$/, ''));
      setNodeData(id, 'analyzing', true);
      setNodeData(id, 'metadata', undefined);

      try {
        const metadata = await analyzeGarment(f);
        setNodeData(id, 'metadata', metadata);
        setNodeData(id, 'productName', metadata.type || f.name.replace(/\.[^/.]+$/, ''));
        toast.success(`Produto analisado: ${metadata.type} (${metadata.color})`);
      } catch (err) {
        toast.error(`Erro na análise: ${err instanceof Error ? err.message : 'Erro'}`);
      } finally {
        setNodeData(id, 'analyzing', false);
      }
    },
    [id, setNodeData]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f && f.type.startsWith('image/')) processFile(f);
    },
    [processFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  return (
    <NodeShell icon="👗" iconBg="#1a2a1a" title="Produto" isGenerating={analyzing} width={160}>
      {preview ? (
        <div className="relative">
          <img src={preview} alt="produto" className="h-[70px] w-full rounded-lg object-cover" />
          {analyzing && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/60">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#666] border-t-[var(--canvas-accent)]" />
            </div>
          )}
          {analyzed && !analyzing && (
            <div className="absolute bottom-1 right-1 rounded bg-green-900/80 px-1 py-0.5 text-[8px] text-green-400">✓ Analisado</div>
          )}
          <button
            onClick={() => {
              setNodeData(id, 'file', undefined);
              setNodeData(id, 'preview', undefined);
              setNodeData(id, 'productName', '');
              setNodeData(id, 'metadata', undefined);
            }}
            className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded bg-black/60 text-[8px] text-white hover:bg-red-600"
          >
            ✕
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex h-[70px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#3a4a3a] bg-[#1a2020] text-[28px] hover:border-[var(--canvas-accent)] transition-colors"
        >
          📤
          <span className="text-[8px] text-[#555]">Arraste ou clique</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleFileInput} />
        </label>
      )}
      {productName && (
        <p className="mt-1 truncate text-[10px] font-semibold text-[#aaa]">{productName}</p>
      )}
      <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Gerar Imagem / Roteiro" />
    </NodeShell>
  );
};

export default ProdutoNode;
