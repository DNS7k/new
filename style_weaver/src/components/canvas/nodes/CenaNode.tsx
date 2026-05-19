import React, { useState, useEffect } from 'react';
import { Position, useReactFlow } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { toast } from 'sonner';

const CenaNode = ({ id }: { id: string }) => {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const { deleteElements } = useReactFlow();

  const sourcePrompt = useCanvasStore((s) => (s.nodeData['gerar-roteiro']?.generatedPrompt as string) || '');
  const editedPrompt = (data.editedPrompt as string) || '';

  useEffect(() => {
    if (sourcePrompt && sourcePrompt !== editedPrompt) {
      setNodeData(id, 'editedPrompt', sourcePrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourcePrompt]);

  const handleCopy = () => {
    if (editedPrompt) {
      navigator.clipboard.writeText(editedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Prompt copiado!');
    }
  };

  const handleDelete = () => {
    deleteElements({ nodes: [{ id }] });
    toast.info('Cena removida');
  };

  const handleReset = () => {
    if (sourcePrompt) {
      setNodeData(id, 'editedPrompt', sourcePrompt);
      toast.info('Prompt restaurado ao original');
    }
  };

  return (
    <NodeShell
      icon="🎬"
      iconBg="#1a1a2a"
      title="Cena"
      width={220}
      headerRight={
        <button
          onClick={handleDelete}
          className="flex h-4 w-4 items-center justify-center rounded border border-[#3a3d4a] text-[9px] text-[#666] hover:text-red-400 hover:border-red-400 transition-colors"
          title="Deletar cena"
        >
          ✕
        </button>
      }
    >
      <PortHandle type="target" position={Position.Left} id="in" tooltip="Entrada: Roteiro" />
      <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Gerar Vídeo" />

      {editedPrompt ? (
        <>
          {editing ? (
            <textarea
              value={editedPrompt}
              onChange={(e) => setNodeData(id, 'editedPrompt', e.target.value)}
              className="w-full resize-none rounded-md border border-[var(--canvas-accent)]/40 bg-[#23263a] px-2 py-1.5 text-[10px] leading-relaxed text-[#ccc] outline-none focus:border-[var(--canvas-accent)] transition-colors"
              rows={6}
              autoFocus
            />
          ) : (
            <div
              className="max-h-[80px] overflow-y-auto rounded-md bg-[#23263a]/50 p-2 text-[10px] leading-relaxed text-[#999] cursor-pointer hover:bg-[#23263a] transition-colors"
              onClick={() => setEditing(true)}
              title="Clique para editar"
            >
              {editedPrompt.length > 200 ? editedPrompt.slice(0, 200) + '…' : editedPrompt}
            </div>
          )}

          <div className="mt-2 flex gap-1">
            <button
              onClick={() => setEditing(!editing)}
              className={`flex-1 rounded-md border px-2 py-1 text-[10px] transition-colors ${
                editing
                  ? 'border-[var(--canvas-accent)] bg-[var(--canvas-accent)]/10 text-[var(--canvas-accent)]'
                  : 'border-[#2a2d3a] text-[#888] hover:border-[var(--canvas-accent)] hover:text-[var(--canvas-accent)]'
              }`}
            >
              {editing ? '✓ Salvar' : '✏️ Editar'}
            </button>
            <button
              onClick={handleCopy}
              className={`flex-1 rounded-md border px-2 py-1 text-[10px] transition-colors ${
                copied
                  ? 'border-[var(--canvas-accent)] text-[var(--canvas-accent)]'
                  : 'border-[#2a2d3a] text-[#888] hover:border-[var(--canvas-accent)] hover:text-[var(--canvas-accent)]'
              }`}
            >
              {copied ? '✓ Copiado!' : '📋 Copiar'}
            </button>
          </div>

          {editedPrompt !== sourcePrompt && sourcePrompt && (
            <div className="mt-1 flex items-center justify-between">
              <p className="text-[8px] text-[var(--canvas-accent)]/60">✏️ Editado</p>
              <button
                onClick={handleReset}
                className="text-[8px] text-[#888] hover:text-[var(--canvas-accent)] transition-colors"
              >
                ↩ Restaurar
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex h-[60px] items-center justify-center text-[10px] text-[#555]">
          Aguardando roteiro...
        </div>
      )}
    </NodeShell>
  );
};

export default CenaNode;
