import { useProductStore } from '@/store/useProductStore';
import { Button } from '@/components/ui/button';
import { Check, RefreshCw, Sliders, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

const ResultsGallery = () => {
  const products = useProductStore((s) => s.products);
  const approveProduct = useProductStore((s) => s.approveProduct);
  const setSelectedProduct = useProductStore((s) => s.setSelectedProduct);

  const completedProducts = products.filter((p) => p.status === 'done');

  if (completedProducts.length === 0) {
    return (
      <div className="animate-fade-in">
        <h2 className="font-display text-3xl font-semibold tracking-tight">Galeria de Resultados</h2>
        <p className="mt-2 text-muted-foreground">
          Os resultados aparecerão aqui conforme forem concluídos.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Galeria de Resultados</h2>
          <p className="mt-2 text-muted-foreground">
            {completedProducts.length} produto{completedProducts.length > 1 ? 's' : ''} finalizado{completedProducts.length > 1 ? 's' : ''}
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Exportar ZIP
        </Button>
      </div>

      <div className="columns-2 gap-4 lg:columns-3">
        {completedProducts.flatMap((product) =>
          product.jobs
            .filter((j) => j.status === 'done' && j.result_url)
            .map((job) => (
              <div
                key={`${product.id}-${job.type}`}
                className="mb-4 break-inside-avoid overflow-hidden rounded-xl border border-border bg-card group animate-slide-up"
              >
                <div className="relative overflow-hidden">
                  {job.type === 'video_review' && job.result_url?.startsWith('http') ? (
                    <video
                      src={job.result_url}
                      controls
                      loop
                      muted
                      playsInline
                      className="w-full aspect-[9/16] object-cover"
                    />
                  ) : (
                    <img
                      src={job.result_url}
                      alt={`${product.name} - ${job.type}`}
                      className={cn(
                        'w-full object-cover transition-transform duration-500 group-hover:scale-105',
                        job.type === 'video_review' ? 'aspect-[9/16]' : 'aspect-[3/4]'
                      )}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between p-3 opacity-0 transition-opacity group-hover:opacity-100">
                    <div>
                      <p className="text-xs font-medium text-primary-foreground">{product.name}</p>
                      <p className="text-[10px] text-primary-foreground/70">
                        {job.type === 'image_studio' && 'Estúdio'}
                        {job.type === 'image_lifestyle' && 'Lifestyle'}
                        {job.type === 'image_detail' && 'Detalhe'}
                        {job.type === 'video_review' && 'Vídeo 360°'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex divide-x divide-border border-t border-border">
                  <button
                    onClick={() => approveProduct(product.id)}
                    className={cn(
                      'flex flex-1 items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors',
                      product.approved
                        ? 'bg-success/10 text-success'
                        : 'text-muted-foreground hover:bg-success/5 hover:text-success'
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {product.approved ? 'Aprovado' : 'Aprovar'}
                  </button>
                  <button className="flex flex-1 items-center justify-center gap-1.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/5 hover:text-accent">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regerar
                  </button>
                  <button
                    onClick={() => setSelectedProduct(product.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/5 hover:text-accent"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    Refinar
                  </button>
                </div>
              </div>
            ))
        )}
      </div>
    </div>
  );
};

export default ResultsGallery;
