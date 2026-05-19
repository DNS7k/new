import React from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import SelectPill from '../controls/SelectPill';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';

const bodyTypes = ['Slim', 'Curvy', 'Plus size', 'Atlética', 'Petite'];
const hairColors = ['Loira', 'Morena', 'Ruiva', 'Negra', 'Platinada', 'Rosa', 'Grisalha'];
const hairStyles = ['Liso longo', 'Liso curto', 'Cacheado', 'Crespo', 'Ondulado', 'Pixie', 'Bob', 'Trançado'];
const skinTones = ['Clara', 'Média', 'Morena', 'Negra', 'Albina'];
const specialFeatures = ['Nenhuma', 'Vitiligo', 'Sardas', 'Tatuagens', 'Piercing', 'Cicatrizes', 'Heterocromia'];
const ages = ['18-22', '23-28', '29-35', '36-45', '45+'];

const AvatarNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);

  const bodyType = (data.bodyType as string) || 'Slim';
  const hairColor = (data.hairColor as string) || 'Loira';
  const hairStyle = (data.hairStyle as string) || 'Liso longo';
  const skinTone = (data.skinTone as string) || 'Clara';
  const special = (data.special as string) || 'Nenhuma';
  const age = (data.age as string) || '23-28';
  const customDesc = (data.customDesc as string) || '';

  return (
    <NodeShell icon="👤" iconBg="#2a1d3a" title="Avatar" width={200}>
      <SelectPill label="Corpo" value={bodyType} options={bodyTypes} onChange={(v) => setNodeData(id, 'bodyType', v)} />
      <SelectPill label="Cabelo" value={hairColor} options={hairColors} onChange={(v) => setNodeData(id, 'hairColor', v)} />
      <SelectPill label="Estilo" value={hairStyle} options={hairStyles} onChange={(v) => setNodeData(id, 'hairStyle', v)} />
      <SelectPill label="Pele" value={skinTone} options={skinTones} onChange={(v) => setNodeData(id, 'skinTone', v)} />
      <SelectPill label="Especial" value={special} options={specialFeatures} onChange={(v) => setNodeData(id, 'special', v)} />
      <SelectPill label="Idade" value={age} options={ages} onChange={(v) => setNodeData(id, 'age', v)} />

      <textarea
        value={customDesc}
        onChange={(e) => setNodeData(id, 'customDesc', e.target.value)}
        placeholder="Detalhes extras: ex. olhos verdes, sardas no nariz, sorriso discreto..."
        className="mt-2 w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1.5 text-[10px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
        rows={2}
      />

      <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Gerar Imagem" />
    </NodeShell>
  );
};

export default AvatarNode;
