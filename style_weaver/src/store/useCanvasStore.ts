import { create } from 'zustand';
import type { Node, Edge } from '@xyflow/react';

export const emptyObj: Record<string, any> = {};

export interface CanvasState {
  credits: number;
  activeTab: 'canvas' | 'gallery' | 'batch';
  setActiveTab: (tab: 'canvas' | 'gallery' | 'batch') => void;
  deductCredits: (amount: number) => void;
  
  // Node data state
  nodeData: Record<string, Record<string, any>>;
  setNodeData: (nodeId: string, key: string, value: any) => void;
  getNodeData: (nodeId: string) => Record<string, any>;
  
  // Generation results
  generatedImages: Array<{
    id: string;
    url: string;
    productName: string;
    type: 'image' | 'video';
    createdAt: string;
  }>;
  addGeneratedImage: (item: CanvasState['generatedImages'][0]) => void;

  // Pending node creation requests (consumed by CanvasFlow)
  pendingNodeCreation: { type: string; ts: number } | null;
  requestCreateNode: (type: string) => void;
  clearPendingNodeCreation: () => void;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  credits: Infinity,
  activeTab: 'canvas',
  
  setActiveTab: (tab) => set({ activeTab: tab }),
  deductCredits: (_amount) => {},  // no-op: unlimited usage
  
  nodeData: {},
  setNodeData: (nodeId, key, value) =>
    set((s) => ({
      nodeData: {
        ...s.nodeData,
        [nodeId]: { ...(s.nodeData[nodeId] || {}), [key]: value },
      },
    })),
  getNodeData: (nodeId) => get().nodeData[nodeId] ?? emptyObj,
  
  generatedImages: [],
  addGeneratedImage: (item) =>
    set((s) => ({ generatedImages: [item, ...s.generatedImages] })),

  pendingNodeCreation: null,
  requestCreateNode: (type) => set({ pendingNodeCreation: { type, ts: Date.now() } }),
  clearPendingNodeCreation: () => set({ pendingNodeCreation: null }),
}));

// Default nodes
export const defaultNodes: Node[] = [
  {
    id: 'avatar',
    type: 'avatarNode',
    position: { x: 80, y: 80 },
    data: { label: 'Avatar' },
  },
  {
    id: 'produto',
    type: 'produtoNode',
    position: { x: 80, y: 260 },
    data: { label: 'Produto' },
  },
  {
    id: 'ambiente',
    type: 'ambienteNode',
    position: { x: 80, y: 440 },
    data: { label: 'Ambiente' },
  },
  {
    id: 'gerar-imagem',
    type: 'gerarImagemNode',
    position: { x: 380, y: 140 },
    data: { label: 'Gerar Imagem' },
  },
  {
    id: 'gerar-roteiro',
    type: 'gerarRoteiroNode',
    position: { x: 380, y: 420 },
    data: { label: 'Gerar Roteiro' },
  },
  {
    id: 'editar-imagem',
    type: 'editarImagemNode',
    position: { x: 660, y: 140 },
    data: { label: 'Editar Imagem' },
  },
  {
    id: 'cena',
    type: 'cenaNode',
    position: { x: 660, y: 420 },
    data: { label: 'Cena' },
  },
  {
    id: 'gerar-video',
    type: 'gerarVideoNode',
    position: { x: 940, y: 260 },
    data: { label: 'Gerar Vídeo' },
  },
];

export const defaultEdges: Edge[] = [
  {
    id: 'avatar-to-gerar',
    source: 'avatar',
    target: 'gerar-imagem',
    sourceHandle: 'out',
    targetHandle: 'in-avatar',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'produto-to-gerar',
    source: 'produto',
    target: 'gerar-imagem',
    sourceHandle: 'out',
    targetHandle: 'in-produto',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'ambiente-to-gerar',
    source: 'ambiente',
    target: 'gerar-imagem',
    sourceHandle: 'out',
    targetHandle: 'in-ambiente',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'gerar-to-editar',
    source: 'gerar-imagem',
    target: 'editar-imagem',
    sourceHandle: 'out',
    targetHandle: 'in',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'produto-to-roteiro',
    source: 'produto',
    target: 'gerar-roteiro',
    sourceHandle: 'out',
    targetHandle: 'in',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'roteiro-to-cena',
    source: 'gerar-roteiro',
    target: 'cena',
    sourceHandle: 'out',
    targetHandle: 'in',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'editar-to-video',
    source: 'editar-imagem',
    target: 'gerar-video',
    sourceHandle: 'out',
    targetHandle: 'in-imagem',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
  {
    id: 'cena-to-video',
    source: 'cena',
    target: 'gerar-video',
    sourceHandle: 'out',
    targetHandle: 'in-cena',
    animated: true,
    style: { stroke: '#3a3d6a' },
  },
];
