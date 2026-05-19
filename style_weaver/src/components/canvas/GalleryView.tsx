import React, { useState, useMemo } from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import {
  listProjects,
  saveCurrentProject,
  loadProject,
  loadAvatarFromProject,
  deleteProject,
  duplicateProject,
  type SavedProject,
} from '@/services/projectStorage';
import ImageLightbox from './ImageLightbox';
import { toast } from 'sonner';

type FilterType = 'all' | 'image' | 'video';
type Tab = 'outputs' | 'projects';

const GalleryView: React.FC = () => {
  const generatedImages = useCanvasStore((s) => s.generatedImages);
  const setActiveTab = useCanvasStore((s) => s.setActiveTab);
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>('outputs');
  const [projects, setProjects] = useState<SavedProject[]>(() => listProjects());
  const [saveName, setSaveName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const refreshProjects = () => setProjects(listProjects());

  const filtered = useMemo(() => {
    if (filter === 'all') return generatedImages;
    return generatedImages.filter((i) => i.type === filter);
  }, [generatedImages, filter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDownload = (url: string, name: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
  };

  const handleDelete = (id: string) => {
    const store = useCanvasStore.getState();
    const updated = store.generatedImages.filter((i) => i.id !== id);
    useCanvasStore.setState({ generatedImages: updated });
    toast.info('Item removido da galeria');
  };

  const handleBulkDownload = () => {
    selectedIds.forEach((id) => {
      const item = generatedImages.find((i) => i.id === id);
      if (item) handleDownload(item.url, `${item.productName}.${item.type === 'video' ? 'mp4' : 'png'}`);
    });
    setSelectedIds(new Set());
  };

  const handleSaveProject = () => {
    if (!saveName.trim()) {
      toast.error('Digite um nome para o projeto');
      return;
    }
    saveCurrentProject(saveName.trim());
    toast.success('Projeto salvo! 💾');
    setSaveName('');
    setShowSaveDialog(false);
    refreshProjects();
  };

  const handleLoadProject = (p: SavedProject) => {
    loadProject(p.id);
    toast.success(`Projeto "${p.name}" carregado`);
    setActiveTab('canvas');
  };

  const handleLoadAvatar = (p: SavedProject) => {
    loadAvatarFromProject(p.id);
    toast.success(`Avatar de "${p.name}" carregado — mude o produto e gere novamente`);
    setActiveTab('canvas');
  };

  const handleDeleteProject = (id: string) => {
    deleteProject(id);
    refreshProjects();
    toast.info('Projeto removido');
  };

  const handleDuplicate = (id: string) => {
    duplicateProject(id);
    refreshProjects();
    toast.success('Projeto duplicado');
  };

  const filters: { label: string; value: FilterType; count: number }[] = [
    { label: 'Todos', value: 'all', count: generatedImages.length },
    { label: '🖼️ Fotos', value: 'image', count: generatedImages.filter((i) => i.type === 'image').length },
    { label: '🎬 Vídeos', value: 'video', count: generatedImages.filter((i) => i.type === 'video').length },
  ];

  return (
    <div className="flex-1 overflow-auto p-3 sm:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#ddd]">Galeria</h2>
          <p className="mt-1 text-xs sm:text-sm text-[#666]">Outputs gerados e projetos salvos</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedIds.size > 0 && (
            <button
              onClick={handleBulkDownload}
              className="rounded-md border border-[var(--canvas-accent)] bg-[var(--canvas-accent)]/10 px-4 py-1.5 text-[11px] font-semibold text-[var(--canvas-accent)] hover:bg-[var(--canvas-accent)]/20 transition-colors"
            >
              ⬇ Baixar {selectedIds.size}
            </button>
          )}
          <button
            onClick={() => setShowSaveDialog(true)}
            className="rounded-md border border-[var(--canvas-accent)] bg-[var(--canvas-accent)] px-4 py-1.5 text-[11px] font-bold text-black hover:bg-[#b8ef47] transition-colors"
          >
            💾 Salvar Projeto
          </button>
        </div>
      </div>

      {/* Save dialog */}
      {showSaveDialog && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--canvas-accent)]/30 bg-[#1a1d27] p-3">
          <input
            autoFocus
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveProject()}
            placeholder="Nome do projeto (ex: Vestido preto + Loira)"
            className="flex-1 rounded-md border border-[#2a2d3a] bg-[#23263a] px-3 py-1.5 text-sm text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)]"
          />
          <button
            onClick={handleSaveProject}
            className="rounded-md bg-[var(--canvas-accent)] px-4 py-1.5 text-xs font-bold text-black hover:bg-[#b8ef47]"
          >
            Salvar
          </button>
          <button
            onClick={() => setShowSaveDialog(false)}
            className="rounded-md border border-[#3a3d4a] px-3 py-1.5 text-xs text-[#888] hover:text-white"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-4 flex gap-1 border-b border-[#2a2d3a]">
        <button
          onClick={() => setTab('outputs')}
          className={`px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'outputs'
              ? 'border-b-2 border-[var(--canvas-accent)] text-[var(--canvas-accent)]'
              : 'text-[#888] hover:text-[#ccc]'
          }`}
        >
          🖼️ Outputs ({generatedImages.length})
        </button>
        <button
          onClick={() => { setTab('projects'); refreshProjects(); }}
          className={`px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'projects'
              ? 'border-b-2 border-[var(--canvas-accent)] text-[var(--canvas-accent)]'
              : 'text-[#888] hover:text-[#ccc]'
          }`}
        >
          📁 Projetos Salvos ({projects.length})
        </button>
      </div>

      {/* OUTPUTS TAB */}
      {tab === 'outputs' && (
        <>
          <div className="mt-4 flex gap-2">
            {filters.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`rounded-md border px-3 py-1 text-[11px] transition-colors ${
                  filter === f.value
                    ? 'border-[var(--canvas-accent)] bg-[var(--canvas-accent)]/10 text-[var(--canvas-accent)]'
                    : 'border-[#3a3d4a] bg-[#23263a] text-[#aaa] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)]'
                }`}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-16 flex flex-col items-center gap-3 text-center">
              <span className="text-4xl">🖼️</span>
              <p className="text-sm text-[#555]">Nenhum conteúdo gerado ainda.</p>
              <p className="text-xs text-[#444]">Use o canvas para gerar imagens e vídeos.</p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className={`group relative overflow-hidden rounded-lg border bg-[#1a1d27] transition-colors ${
                    selectedIds.has(item.id) ? 'border-[var(--canvas-accent)]' : 'border-[#2a2d3a] hover:border-[#4a4d6a]'
                  }`}
                >
                  <button
                    onClick={() => toggleSelect(item.id)}
                    className={`absolute left-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded border text-[10px] transition-colors ${
                      selectedIds.has(item.id)
                        ? 'border-[var(--canvas-accent)] bg-[var(--canvas-accent)] text-black'
                        : 'border-[#555] bg-black/50 text-transparent hover:border-[var(--canvas-accent)]'
                    }`}
                  >
                    ✓
                  </button>

                  <div
                    className="aspect-[3/4] w-full overflow-hidden bg-[#23263a] cursor-pointer"
                    onClick={() => {
                      if (item.url.startsWith('data:') || item.url.startsWith('http')) {
                        setLightboxSrc(item.url);
                      }
                    }}
                  >
                    {item.type === 'video' ? (
                      item.url.startsWith('http') || item.url.startsWith('data:') ? (
                        <video src={item.url} muted loop playsInline className="h-full w-full object-cover"
                          onMouseEnter={(e) => (e.target as HTMLVideoElement).play()}
                          onMouseLeave={(e) => (e.target as HTMLVideoElement).pause()}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-3xl">🎬</div>
                      )
                    ) : item.url.startsWith('data:') || item.url.startsWith('http') ? (
                      <img src={item.url} alt={item.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-3xl">🖼️</div>
                    )}
                  </div>

                  <div className="p-3">
                    <div className="flex items-center gap-1">
                      <span className="text-xs">{item.type === 'video' ? '🎬' : '🖼️'}</span>
                      <p className="truncate text-[11px] font-medium text-[#ccc]">{item.productName}</p>
                    </div>
                    <p className="mt-0.5 text-[9px] text-[#555]">
                      {new Date(item.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <div className="mt-2 flex gap-1">
                      <button
                        onClick={() => handleDownload(item.url, `${item.productName}.${item.type === 'video' ? 'mp4' : 'png'}`)}
                        className="flex-1 rounded border border-[#2a2d3a] px-2 py-0.5 text-[9px] text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors"
                      >
                        ⬇ Baixar
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="rounded border border-[#2a2d3a] px-2 py-0.5 text-[9px] text-[#888] hover:text-red-400 hover:border-red-400 transition-colors"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* PROJECTS TAB */}
      {tab === 'projects' && (
        <>
          {projects.length === 0 ? (
            <div className="mt-16 flex flex-col items-center gap-3 text-center">
              <span className="text-4xl">📁</span>
              <p className="text-sm text-[#555]">Nenhum projeto salvo.</p>
              <p className="text-xs text-[#444]">Clique em "Salvar Projeto" para guardar seu trabalho atual.</p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const avatarData = p.nodeData['avatar'] || {};
                const produtoData = p.nodeData['produto'] || {};
                const imgCount = p.generatedImages.filter(i => i.type === 'image').length;
                const vidCount = p.generatedImages.filter(i => i.type === 'video').length;

                return (
                  <div key={p.id} className="overflow-hidden rounded-lg border border-[#2a2d3a] bg-[#1a1d27] hover:border-[#4a4d6a] transition-colors">
                    {/* Thumbnail */}
                    <div className="flex h-[140px] overflow-hidden bg-[#23263a]">
                      {p.generatedImages.slice(0, 3).map((img, i) =>
                        img.url.startsWith('data:') ? (
                          <img
                            key={i}
                            src={img.url}
                            alt=""
                            className="h-full flex-1 object-cover cursor-pointer"
                            onClick={() => setLightboxSrc(img.url)}
                          />
                        ) : (
                          <div key={i} className="flex h-full flex-1 items-center justify-center text-2xl">🖼️</div>
                        )
                      )}
                      {p.generatedImages.length === 0 && (
                        <div className="flex h-full w-full items-center justify-center text-3xl text-[#333]">📁</div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <h3 className="text-sm font-semibold text-[#ddd] truncate">{p.name}</h3>

                      {/* Avatar summary */}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {avatarData.bodyType && (
                          <span className="rounded-full bg-[#23263a] px-2 py-0.5 text-[9px] text-[#aaa]">
                            {avatarData.bodyType}
                          </span>
                        )}
                        {avatarData.hairColor && (
                          <span className="rounded-full bg-[#23263a] px-2 py-0.5 text-[9px] text-[#aaa]">
                            {avatarData.hairColor}
                          </span>
                        )}
                        {avatarData.skinTone && (
                          <span className="rounded-full bg-[#23263a] px-2 py-0.5 text-[9px] text-[#aaa]">
                            {avatarData.skinTone}
                          </span>
                        )}
                        {avatarData.special && avatarData.special !== 'Nenhuma' && (
                          <span className="rounded-full bg-[#2a1d3a] px-2 py-0.5 text-[9px] text-purple-300">
                            {avatarData.special}
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-[9px] text-[#555]">
                        {imgCount > 0 && `${imgCount} foto${imgCount > 1 ? 's' : ''}`}
                        {imgCount > 0 && vidCount > 0 && ' · '}
                        {vidCount > 0 && `${vidCount} vídeo${vidCount > 1 ? 's' : ''}`}
                        {imgCount === 0 && vidCount === 0 && 'Sem conteúdo gerado'}
                        {' · '}
                        {new Date(p.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                      </p>

                      {/* Actions */}
                      <div className="mt-3 flex gap-1.5">
                        <button
                          onClick={() => handleLoadProject(p)}
                          className="flex-1 rounded border border-[var(--canvas-accent)] px-2 py-1 text-[10px] font-semibold text-[var(--canvas-accent)] hover:bg-[var(--canvas-accent)]/10 transition-colors"
                          title="Carrega tudo: avatar, produto, ambiente, imagens"
                        >
                          📂 Carregar tudo
                        </button>
                        <button
                          onClick={() => handleLoadAvatar(p)}
                          className="flex-1 rounded border border-[#3a3d4a] px-2 py-1 text-[10px] text-[#aaa] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors"
                          title="Carrega só a modelo — mude o produto e gere novamente"
                        >
                          👤 Só a modelo
                        </button>
                      </div>
                      <div className="mt-1.5 flex gap-1.5">
                        <button
                          onClick={() => handleDuplicate(p.id)}
                          className="flex-1 rounded border border-[#3a3d4a] px-2 py-1 text-[10px] text-[#888] hover:text-[#aaa] transition-colors"
                        >
                          📋 Duplicar
                        </button>
                        <button
                          onClick={() => handleDeleteProject(p.id)}
                          className="flex-1 rounded border border-[#3a3d4a] px-2 py-1 text-[10px] text-[#888] hover:text-red-400 hover:border-red-400 transition-colors"
                        >
                          🗑 Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Lightbox */}
      {lightboxSrc && (
        <ImageLightbox src={lightboxSrc} alt="Preview" onClose={() => setLightboxSrc(null)} />
      )}
    </div>
  );
};

export default GalleryView;
