import { useCallback, useState } from 'react';
import { Upload, ImagePlus } from 'lucide-react';
import { useProductStore } from '@/store/useProductStore';
import { cn } from '@/lib/utils';

const UploadZone = () => {
  const [isDragging, setIsDragging] = useState(false);
  const addProducts = useProductStore((s) => s.addProducts);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      const validFiles = Array.from(files).filter((f) =>
        ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
      );
      if (validFiles.length) addProducts(validFiles);
    },
    [addProducts]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h2 className="font-display text-3xl font-semibold tracking-tight">
          Upload de Produtos
        </h2>
        <p className="mt-2 text-muted-foreground">
          Arraste fotos dos seus produtos e a IA gera conteúdo profissional automaticamente.
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-300',
          isDragging
            ? 'border-accent bg-accent/5 scale-[1.01]'
            : 'border-border bg-card hover:border-accent/50 hover:bg-accent/5'
        )}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className={cn(
          'flex h-16 w-16 items-center justify-center rounded-2xl transition-colors',
          isDragging ? 'bg-accent/20' : 'bg-secondary'
        )}>
          {isDragging ? (
            <ImagePlus className="h-7 w-7 text-accent" />
          ) : (
            <Upload className="h-7 w-7 text-muted-foreground" />
          )}
        </div>
        <p className="mt-4 text-sm font-medium text-foreground">
          {isDragging ? 'Solte para fazer upload' : 'Arraste e solte suas fotos aqui'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          JPG, PNG ou WEBP até 10MB • Upload múltiplo
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4">
        {[
          { label: '3 Fotos Pro', desc: 'Estúdio, lifestyle e detalhe' },
          { label: '1 Vídeo 360°', desc: 'Review editorial em 8-12s' },
          { label: 'Análise IA', desc: 'Detecção automática de peça' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl bg-card border border-border p-4">
            <p className="text-sm font-medium text-foreground">{item.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UploadZone;
