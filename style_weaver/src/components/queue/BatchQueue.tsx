import { useProductStore } from '@/store/useProductStore';
import { cn } from '@/lib/utils';
import { Check, Loader2, AlertCircle, Clock, Image, Film } from 'lucide-react';
import type { JobStatus } from '@/types/product';

const statusConfig: Record<JobStatus, { icon: typeof Check; label: string; color: string }> = {
  pending: { icon: Clock, label: 'Pendente', color: 'text-muted-foreground' },
  analyzing: { icon: Loader2, label: 'Analisando...', color: 'text-warning' },
  generating: { icon: Loader2, label: 'Gerando...', color: 'text-accent' },
  done: { icon: Check, label: 'Concluído', color: 'text-success' },
  error: { icon: AlertCircle, label: 'Erro', color: 'text-destructive' },
};

const BatchQueue = () => {
  const products = useProductStore((s) => s.products);

  const totalJobs = products.reduce((acc, p) => acc + p.jobs.length, 0);
  const doneJobs = products.reduce(
    (acc, p) => acc + p.jobs.filter((j) => j.status === 'done').length,
    0
  );
  const estimatedCost = products.length * 0.85;

  if (products.length === 0) {
    return (
      <div className="animate-fade-in">
        <h2 className="font-display text-3xl font-semibold tracking-tight">Fila de Geração</h2>
        <p className="mt-2 text-muted-foreground">Nenhum produto na fila. Faça upload para começar.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Fila de Geração</h2>
          <p className="mt-2 text-muted-foreground">
            {doneJobs}/{totalJobs} jobs concluídos • Custo estimado: R$ {estimatedCost.toFixed(2)}
          </p>
        </div>
        <div className="text-right">
          <div className="h-2 w-40 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-500"
              style={{ width: `${totalJobs ? (doneJobs / totalJobs) * 100 : 0}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {totalJobs ? Math.round((doneJobs / totalJobs) * 100) : 0}% completo
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => {
          const cfg = statusConfig[product.status];
          const StatusIcon = cfg.icon;
          const isAnimating = product.status === 'analyzing' || product.status === 'generating';

          return (
            <div
              key={product.id}
              className="group overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <p className="truncate text-sm font-medium text-primary-foreground">{product.name}</p>
                  <div className={cn('mt-1 flex items-center gap-1.5 text-xs', cfg.color === 'text-success' ? 'text-primary-foreground/90' : 'text-primary-foreground/70')}>
                    <StatusIcon className={cn('h-3 w-3', isAnimating && 'animate-spin')} />
                    {cfg.label}
                  </div>
                </div>
              </div>

              {product.detected && (
                <div className="border-t border-border px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                      {product.detected.type}
                    </span>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                      {product.detected.color}
                    </span>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                      {product.detected.fabric_hint}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-4 divide-x divide-border border-t border-border">
                {product.jobs.map((job) => {
                  const isImage = job.type.startsWith('image');
                  const JobIcon = isImage ? Image : Film;
                  return (
                    <div key={job.type} className="flex flex-col items-center py-2">
                      <JobIcon className={cn(
                        'h-3.5 w-3.5',
                        job.status === 'done' ? 'text-success' :
                        job.status === 'generating' ? 'text-accent animate-pulse-soft' :
                        'text-muted-foreground'
                      )} />
                      {job.status === 'generating' && (
                        <div className="mt-1 h-0.5 w-6 rounded-full bg-muted">
                          <div className="h-full rounded-full bg-accent animate-pulse-soft" style={{ width: `${job.progress}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BatchQueue;
