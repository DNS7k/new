import React, { useCallback, useState } from 'react';
import { toast } from 'sonner';

interface BatchItem {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'analyzing' | 'generating' | 'done' | 'error';
  name: string;
}

const BatchView: React.FC = () => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [running, setRunning] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    const newItems = files.map((f) => ({
      id: Math.random().toString(36).substring(2, 10),
      file: f,
      preview: URL.createObjectURL(f),
      status: 'pending' as const,
      name: f.name.replace(/\.[^/.]+$/, ''),
    }));
    setItems((prev) => [...prev, ...newItems]);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    const newItems = files.map((f) => ({
      id: Math.random().toString(36).substring(2, 10),
      file: f,
      preview: URL.createObjectURL(f),
      status: 'pending' as const,
      name: f.name.replace(/\.[^/.]+$/, ''),
    }));
    setItems((prev) => [...prev, ...newItems]);
  }, []);

  const doneCount = items.filter((i) => i.status === 'done').length;

  return (
    <div className="flex-1 overflow-auto p-3 sm:p-8">
      <h2 className="text-xl sm:text-2xl font-semibold text-[#ddd]">Modo Batch</h2>
      <p className="mt-1 text-xs sm:text-sm text-[#666]">Arraste até 50 produtos para processamento em lote</p>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="mt-4 flex h-32 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-[#2a2d3a] bg-[#1a1d27] text-sm text-[#555] transition-colors hover:border-[var(--canvas-accent)] hover:text-[#888]"
      >
        📤 Arraste imagens aqui ou clique para selecionar
        <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
      </label>

      {items.length > 0 && (
        <>
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="h-2 w-full sm:w-48 overflow-hidden rounded-full bg-[#23263a]">
                <div
                  className="h-full bg-[var(--canvas-accent)] transition-all"
                  style={{ width: `${items.length > 0 ? (doneCount / items.length) * 100 : 0}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-[#666]">{doneCount} de {items.length} concluídos</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#555]">
                {items.length} produtos × 80 créd. = {items.length * 80} créditos
              </span>
              <button
                onClick={() => {
                  setRunning(true);
                  toast.info('Processamento batch iniciado!');
                }}
                disabled={running}
                className="rounded-md bg-[var(--canvas-accent)] px-4 py-1.5 text-[11px] font-bold text-[#0f1117] hover:bg-[#d4ff70] disabled:opacity-50"
              >
                {running ? 'Processando...' : 'Gerar Tudo'}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-[#2a2d3a] bg-[#1a1d27] p-3">
                <img src={item.preview} alt={item.name} className="h-24 w-full rounded object-cover" />
                <p className="mt-1 truncate text-[11px] text-[#aaa]">{item.name}</p>
                <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[9px] ${
                  item.status === 'done' ? 'bg-green-900/30 text-green-400' :
                  item.status === 'error' ? 'bg-red-900/30 text-red-400' :
                  item.status === 'generating' ? 'bg-yellow-900/30 text-yellow-400' :
                  'bg-[#23263a] text-[#666]'
                }`}>
                  {item.status === 'done' ? '✓ Concluído' :
                   item.status === 'error' ? '✕ Erro' :
                   item.status === 'generating' ? '⟳ Gerando' :
                   '○ Pendente'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default BatchView;
