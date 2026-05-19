import React from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { cn } from '@/lib/utils';

const environments = [
  { id: 'studio', label: 'Estúdio', emoji: '⬜' },
  { id: 'outdoor', label: 'Outdoor', emoji: '🌿' },
  { id: 'apartment', label: 'Apartamento', emoji: '🏠' },
  { id: 'beach', label: 'Praia', emoji: '🏖️' },
  { id: 'custom', label: 'Outro', emoji: '✏️' },
];

const AmbienteNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const selected = (data.environment as string) || 'studio';
  const customEnv = (data.customEnv as string) || '';

  return (
    <NodeShell icon="🌅" iconBg="#1a1a2a" title="Ambiente" width={160}>
      <div className="grid grid-cols-2 gap-1">
        {environments.map((env) => (
          <button
            key={env.id}
            onClick={() => setNodeData(id, 'environment', env.id)}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-md border py-2 text-center transition-colors',
              selected === env.id
                ? 'border-[var(--canvas-accent)] bg-[#2a1525] text-[var(--canvas-accent)]'
                : 'border-[#2a2d3a] bg-[#23263a] text-[#888] hover:border-[#4a4d6a]',
              env.id === 'custom' && 'col-span-2'
            )}
          >
            <span className="text-base">{env.emoji}</span>
            <span className="text-[8px]">{env.label}</span>
          </button>
        ))}
      </div>

      {selected === 'custom' && (
        <textarea
          value={customEnv}
          onChange={(e) => setNodeData(id, 'customEnv', e.target.value)}
          placeholder="Descreva o local: ex. cafeteria aconchegante, jardim com flores, loja de luxo..."
          className="mt-2 w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1.5 text-[10px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
          rows={2}
        />
      )}

      <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Gerar Imagem" />
    </NodeShell>
  );
};

export default AmbienteNode;
