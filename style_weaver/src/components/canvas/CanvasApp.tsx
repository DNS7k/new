import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  type Connection,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import Toolbar from './Toolbar';
import GalleryView from './GalleryView';
import BatchView from './BatchView';
import MobileActionMenu from './MobileActionMenu';
import MobileCreationBar from './MobileCreationBar';
import AvatarNode from './nodes/AvatarNode';
import ProdutoNode from './nodes/ProdutoNode';
import AmbienteNode from './nodes/AmbienteNode';
import GerarImagemNode from './nodes/GerarImagemNode';
import EditarImagemNode from './nodes/EditarImagemNode';
import GerarRoteiroNode from './nodes/GerarRoteiroNode';
import CenaNode from './nodes/CenaNode';
import GerarVideoNode from './nodes/GerarVideoNode';
import { useCanvasStore, defaultNodes, defaultEdges } from '@/store/useCanvasStore';
import { toast } from 'sonner';

const nodeTypes: NodeTypes = {
  avatarNode: AvatarNode,
  produtoNode: ProdutoNode,
  ambienteNode: AmbienteNode,
  gerarImagemNode: GerarImagemNode,
  editarImagemNode: EditarImagemNode,
  gerarRoteiroNode: GerarRoteiroNode,
  cenaNode: CenaNode,
  gerarVideoNode: GerarVideoNode,
};

// Connection validation rules: which node types can connect to which target handles
const validConnections: Record<string, string[]> = {
  avatarNode: ['in-avatar'],
  produtoNode: ['in-produto', 'in'],
  ambienteNode: ['in-ambiente'],
  gerarImagemNode: ['in'],
  editarImagemNode: ['in-imagem'],
  gerarRoteiroNode: ['out'], // source only, targets: cenaNode
  cenaNode: ['in-cena'],
};

// Which source node types are accepted by which target handles
const targetAccepts: Record<string, string[]> = {
  'in-avatar': ['avatarNode'],
  'in-produto': ['produtoNode'],
  'in-ambiente': ['ambienteNode'],
  'in': ['gerarImagemNode', 'produtoNode'],
  'in-imagem': ['editarImagemNode', 'gerarImagemNode'],
  'in-cena': ['cenaNode'],
};

const CanvasFlow: React.FC = () => {
  const { activeTab, pendingNodeCreation, clearPendingNodeCreation } = useCanvasStore();
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);
  const { fitView, screenToFlowPosition, getViewport } = useReactFlow();
  const historyRef = useRef<{ nodes: typeof nodes; edges: typeof edges }[]>([]);

  // Save state for undo
  const saveHistory = useCallback(() => {
    historyRef.current.push({
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
    });
    if (historyRef.current.length > 30) historyRef.current.shift();
  }, [nodes, edges]);

  const isValidConnection = useCallback(
    (connection: Connection) => {
      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);
      if (!sourceNode || !targetNode) return false;

      // Don't allow self-connections
      if (connection.source === connection.target) return false;

      const targetHandle = connection.targetHandle || 'in';
      const accepted = targetAccepts[targetHandle];
      if (!accepted) return true; // if no rules, allow

      return accepted.includes(sourceNode.type || '');
    },
    [nodes]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (!isValidConnection(params)) {
        toast.error('Conexão inválida — tipos incompatíveis');
        return;
      }
      saveHistory();
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: '#3a3d6a' },
          },
          eds
        )
      );
    },
    [setEdges, isValidConnection, saveHistory]
  );

  // Action handlers (used by both keyboard shortcuts and mobile menu)
  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev) {
      setNodes(prev.nodes);
      setEdges(prev.edges);
      toast.info('Ação desfeita');
    } else {
      toast.info('Nada para desfazer');
    }
  }, [setNodes, setEdges]);

  const handleCenter = useCallback(() => {
    fitView({ padding: 0.3, duration: 400 });
  }, [fitView]);

  const handleDuplicate = useCallback(() => {
    const selected = nodes.filter((n) => n.selected);
    if (selected.length === 0) {
      toast.info('Selecione um node primeiro');
      return;
    }
    saveHistory();
    const newNodes = selected.map((n) => ({
      ...n,
      id: `${n.id}-copy-${Date.now()}`,
      position: { x: n.position.x + 40, y: n.position.y + 40 },
      selected: false,
    }));
    setNodes((nds) => [...nds, ...newNodes]);
    toast.info(`${newNodes.length} node(s) duplicado(s)`);
  }, [nodes, setNodes, saveHistory]);

  const handleDelete = useCallback(() => {
    const selected = nodes.filter((n) => n.selected);
    if (selected.length === 0) {
      toast.info('Selecione um node primeiro');
      return;
    }
    saveHistory();
    const ids = new Set(selected.map((n) => n.id));
    setNodes((nds) => nds.filter((n) => !ids.has(n.id)));
    setEdges((eds) => eds.filter((e) => !ids.has(e.source) && !ids.has(e.target)));
    toast.info(`${selected.length} node(s) removido(s)`);
  }, [nodes, setNodes, setEdges, saveHistory]);

  const selectedCount = useMemo(() => nodes.filter((n) => n.selected).length, [nodes]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Ctrl+Z — Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      // R — Reset zoom
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleCenter();
        return;
      }

      // Ctrl+D — Duplicate selected
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        handleDuplicate();
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleUndo, handleCenter, handleDuplicate]);

  // Consume pending node creation requests from the mobile creation bar
  useEffect(() => {
    if (!pendingNodeCreation) return;
    saveHistory();
    const vp = getViewport();
    // Place new node near the visible center of the viewport, with small jitter
    const center = screenToFlowPosition({
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 80,
      y: window.innerHeight / 2 + (Math.random() - 0.5) * 80,
    });
    const id = `${pendingNodeCreation.type}-${Date.now()}`;
    const labels: Record<string, string> = {
      avatarNode: 'Avatar',
      produtoNode: 'Produto',
      ambienteNode: 'Ambiente',
      gerarImagemNode: 'Gerar Imagem',
      editarImagemNode: 'Editar Imagem',
      gerarRoteiroNode: 'Gerar Roteiro',
      cenaNode: 'Cena',
      gerarVideoNode: 'Gerar Vídeo',
    };
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: pendingNodeCreation.type,
        position: center,
        data: { label: labels[pendingNodeCreation.type] ?? 'Node' },
      },
    ]);
    toast.info(`${labels[pendingNodeCreation.type] ?? 'Node'} adicionado`);
    clearPendingNodeCreation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingNodeCreation]);

  const edgeOptions = useMemo(
    () => ({
      type: 'smoothstep',
      style: { stroke: '#3a3d6a', strokeWidth: 1.5 },
      animated: true,
    }),
    []
  );

  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches;

  return (
    <div className="flex h-[100dvh] w-screen flex-col bg-[#0f1117] overflow-hidden">
      <Toolbar />

      {activeTab === 'canvas' && (
        <div className="flex-1 relative touch-none">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={(changes) => {
              if (changes.some((c) => c.type === 'remove')) saveHistory();
              onNodesChange(changes);
            }}
            onEdgesChange={(changes) => {
              if (changes.some((c) => c.type === 'remove')) saveHistory();
              onEdgesChange(changes);
            }}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={edgeOptions}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            minZoom={0.2}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
            deleteKeyCode={['Delete', 'Backspace']}
            panOnDrag
            panOnScroll={false}
            zoomOnPinch
            zoomOnDoubleClick={false}
            preventScrolling
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="#1a1d27"
            />
            <Controls
              position="bottom-left"
              showInteractive={false}
            />
            {!isMobile && (
              <MiniMap
                position="bottom-right"
                nodeColor="#2a2d3a"
                maskColor="rgba(15, 17, 23, 0.8)"
                style={{ width: 150, height: 100 }}
              />
            )}
          </ReactFlow>

          {/* Shortcut hints — desktop only */}
          <div className="hidden md:flex absolute bottom-3 left-1/2 -translate-x-1/2 gap-3 rounded-lg bg-[#1a1d27]/90 border border-[#2a2d3a] px-4 py-1.5 text-[10px] text-[#555]">
            <span><kbd className="rounded bg-[#2a2d3a] px-1 text-[#888]">Ctrl+Z</kbd> Desfazer</span>
            <span><kbd className="rounded bg-[#2a2d3a] px-1 text-[#888]">R</kbd> Centralizar</span>
            <span><kbd className="rounded bg-[#2a2d3a] px-1 text-[#888]">Del</kbd> Remover</span>
            <span><kbd className="rounded bg-[#2a2d3a] px-1 text-[#888]">Ctrl+D</kbd> Duplicar</span>
          </div>

          <MobileActionMenu
            onUndo={handleUndo}
            onCenter={handleCenter}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            selectedCount={selectedCount}
          />
        </div>
      )}

      {activeTab === 'canvas' && <MobileCreationBar />}

      {activeTab === 'gallery' && <GalleryView />}
      {activeTab === 'batch' && <BatchView />}
    </div>
  );
};

const CanvasApp: React.FC = () => (
  <ReactFlowProvider>
    <CanvasFlow />
  </ReactFlowProvider>
);

export default CanvasApp;
