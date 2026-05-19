import { useProductStore } from '@/store/useProductStore';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const backgrounds = [
  { id: 'white_studio', label: 'Estúdio Branco' },
  { id: 'outdoor', label: 'Ao Ar Livre' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'parisian', label: 'Varanda Paris' },
  { id: 'concrete', label: 'Concreto Minimal' },
];

const models = [
  { id: 'blonde_slim_natural', label: 'Loira Natural' },
  { id: 'brunette_curvy', label: 'Morena' },
  { id: 'redhead_editorial', label: 'Ruiva Editorial' },
  { id: 'diverse_inclusive', label: 'Diversidade' },
];

const poses = [
  { id: 'frontal', label: 'Frontal' },
  { id: 'three_quarter', label: '3/4' },
  { id: 'back', label: 'Costas' },
  { id: 'seated', label: 'Sentada' },
];

const videoFormats = [
  { id: '9:16', label: '9:16 Reels' },
  { id: '16:9', label: '16:9 YouTube' },
  { id: '1:1', label: '1:1 Feed' },
];

const RefinementPanel = () => {
  const selectedId = useProductStore((s) => s.selectedProductId);
  const products = useProductStore((s) => s.products);
  const setSelectedProduct = useProductStore((s) => s.setSelectedProduct);
  const updateProduct = useProductStore((s) => s.updateProduct);

  const product = products.find((p) => p.id === selectedId);

  if (!product) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 animate-slide-up border-l border-border bg-background shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h3 className="font-display text-lg font-semibold">Refinamento</h3>
        <button
          onClick={() => setSelectedProduct(null)}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="h-[calc(100vh-65px)] overflow-y-auto px-5 py-4 space-y-6">
        {/* Preview */}
        <div className="overflow-hidden rounded-xl border border-border">
          <img src={product.image_url} alt={product.name} className="aspect-[3/4] w-full object-cover" />
        </div>

        {/* Detected info */}
        {product.detected && (
          <div className="rounded-xl bg-card border border-border p-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">Detectado pela IA</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{product.detected.type}</span>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{product.detected.color}</span>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{product.detected.fabric_hint}</span>
            </div>
          </div>
        )}

        {/* Background */}
        <OptionGroup
          title="Fundo"
          options={backgrounds}
          selected={product.background_preset}
          onSelect={(id) => updateProduct(product.id, { background_preset: id })}
        />

        {/* Model preset */}
        <OptionGroup
          title="Modelo"
          options={models}
          selected={product.model_preset}
          onSelect={(id) => updateProduct(product.id, { model_preset: id })}
        />

        {/* Pose */}
        <OptionGroup title="Pose" options={poses} selected="frontal" onSelect={() => {}} />

        {/* Video format */}
        <OptionGroup title="Formato do Vídeo" options={videoFormats} selected="9:16" onSelect={() => {}} />

        <Button variant="accent" className="w-full">
          Aplicar e Regerar
        </Button>
      </div>
    </div>
  );
};

const OptionGroup = ({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: { id: string; label: string }[];
  selected: string;
  onSelect: (id: string) => void;
}) => (
  <div>
    <p className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.id}
          onClick={() => onSelect(opt.id)}
          className={cn(
            'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
            selected === opt.id
              ? 'border-accent bg-accent/10 text-accent'
              : 'border-border text-muted-foreground hover:border-accent/50 hover:text-foreground'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  </div>
);

export default RefinementPanel;
