import { create } from 'zustand';
import type { Product, JobStatus, GenerationJob } from '@/types/product';
import { analyzeGarment, generateContent, generateVideo, pollVideoStatus } from '@/services/fashionAI';
import { toast } from 'sonner';

interface ProductStore {
  products: Product[];
  selectedProductId: string | null;
  addProducts: (files: File[]) => void;
  setProductStatus: (id: string, status: JobStatus) => void;
  setSelectedProduct: (id: string | null) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  approveProduct: (id: string) => void;
  removeProduct: (id: string) => void;
  processProduct: (id: string) => void;
  regenerateJob: (productId: string, jobType: GenerationJob['type']) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 10);

const createProduct = (file: File): Product => ({
  id: generateId(),
  name: file.name.replace(/\.[^/.]+$/, ''),
  image_url: URL.createObjectURL(file),
  file,
  status: 'pending',
  jobs: [
    { type: 'image_studio', status: 'pending', progress: 0 },
    { type: 'image_lifestyle', status: 'pending', progress: 0 },
    { type: 'image_detail', status: 'pending', progress: 0 },
    { type: 'video_review', status: 'pending', progress: 0 },
  ],
  model_preset: 'blonde_slim_natural',
  background_preset: 'white_studio',
  approved: false,
  created_at: new Date().toISOString(),
});

const updateJobInProduct = (
  product: Product,
  jobType: GenerationJob['type'],
  updates: Partial<GenerationJob>
): Product => {
  const jobs = product.jobs.map((j) =>
    j.type === jobType ? { ...j, ...updates } : j
  );
  const allDone = jobs.every((j) => j.status === 'done');
  const status: JobStatus = allDone ? 'done' : product.status;
  return { ...product, jobs, status };
};

async function processVideoJob(
  productId: string,
  metadata: Product['detected'],
  modelPreset: string,
  backgroundPreset: string,
  setFn: (updater: (state: { products: Product[] }) => { products: Product[] }) => void,
  getFn: () => { products: Product[] }
) {
  if (!metadata) return;

  // Mark as generating
  setFn((state) => ({
    products: state.products.map((p) =>
      p.id === productId ? updateJobInProduct(p, 'video_review', { status: 'generating', progress: 10 }) : p
    ),
  }));

  try {
    // Start video generation
    const { operation_name } = await generateVideo(metadata, modelPreset, backgroundPreset);

    // Update progress
    setFn((state) => ({
      products: state.products.map((p) =>
        p.id === productId ? updateJobInProduct(p, 'video_review', { status: 'generating', progress: 30 }) : p
      ),
    }));

    // Poll for completion (max 5 minutes)
    const maxAttempts = 30;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 10000)); // Wait 10s between polls

      const progress = Math.min(30 + Math.round((i / maxAttempts) * 60), 90);
      setFn((state) => ({
        products: state.products.map((p) =>
          p.id === productId ? updateJobInProduct(p, 'video_review', { progress }) : p
        ),
      }));

      const result = await pollVideoStatus(operation_name);

      if (result.done && result.video_url) {
        setFn((state) => ({
          products: state.products.map((p) =>
            p.id === productId
              ? updateJobInProduct(p, 'video_review', { status: 'done', progress: 100, result_url: result.video_url })
              : p
          ),
        }));
        toast.success('Vídeo gerado com sucesso! 🎬');
        return;
      }

      if (result.done && !result.video_url) {
        throw new Error('Vídeo gerado mas sem URL disponível');
      }
    }

    throw new Error('Timeout: vídeo demorou demais para gerar');
  } catch (err) {
    console.error('Video generation error:', err);
    setFn((state) => ({
      products: state.products.map((p) =>
        p.id === productId ? updateJobInProduct(p, 'video_review', { status: 'error', progress: 0 }) : p
      ),
    }));
    toast.error(`Erro ao gerar vídeo: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
  }
}

export const useProductStore = create<ProductStore>((set, get) => ({
  products: [],
  selectedProductId: null,

  addProducts: (files) => {
    const newProducts = files.map(createProduct);
    set((state) => ({ products: [...state.products, ...newProducts] }));
    newProducts.forEach((p) => {
      get().processProduct(p.id);
    });
  },

  setProductStatus: (id, status) =>
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? { ...p, status } : p)),
    })),

  setSelectedProduct: (id) => set({ selectedProductId: id }),

  updateProduct: (id, updates) =>
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),

  approveProduct: (id) =>
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? { ...p, approved: true } : p)),
    })),

  removeProduct: (id) =>
    set((state) => ({ products: state.products.filter((p) => p.id !== id) })),

  processProduct: async (id) => {
    const { updateProduct } = get();
    const product = get().products.find((p) => p.id === id);
    if (!product?.file) return;

    // Phase 1: Analyze garment
    updateProduct(id, { status: 'analyzing' });
    toast.info(`Analisando: ${product.name}...`);

    try {
      const metadata = await analyzeGarment(product.file);
      updateProduct(id, { status: 'generating', detected: metadata });
      toast.success(`${product.name}: ${metadata.type} (${metadata.color}) detectado`);

      // Phase 2: Generate images (sequentially to avoid rate limits)
      const imageJobTypes: GenerationJob['type'][] = ['image_studio', 'image_lifestyle', 'image_detail'];

      for (const jobType of imageJobTypes) {
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? updateJobInProduct(p, jobType, { status: 'generating', progress: 30 }) : p
          ),
        }));

        try {
          const result = await generateContent(
            jobType,
            metadata,
            product.model_preset,
            product.background_preset,
            product.file
          );

          set((state) => ({
            products: state.products.map((p) =>
              p.id === id
                ? updateJobInProduct(p, jobType, {
                    status: 'done',
                    progress: 100,
                    result_url: result.image_url || p.image_url,
                  })
                : p
            ),
          }));
        } catch (err) {
          console.error(`Error generating ${jobType}:`, err);
          set((state) => ({
            products: state.products.map((p) =>
              p.id === id ? updateJobInProduct(p, jobType, { status: 'error', progress: 0 }) : p
            ),
          }));
          toast.error(`Erro ao gerar ${jobType} para ${product.name}`);
        }

        await new Promise((r) => setTimeout(r, 1500));
      }

      // Phase 3: Generate video with Veo 3 (runs in parallel after images)
      const updatedProduct = get().products.find((p) => p.id === id);
      processVideoJob(id, metadata, product.model_preset, product.background_preset, set, get);

      // Check if images are all done
      const finalProduct = get().products.find((p) => p.id === id);
      const imagesDone = finalProduct?.jobs.filter((j) => j.type !== 'video_review').every((j) => j.status === 'done');
      if (imagesDone) {
        toast.success(`${product.name}: imagens concluídas! Vídeo em geração... 🎬`);
      }
    } catch (err) {
      console.error('Analysis error:', err);
      updateProduct(id, { status: 'error' });
      toast.error(`Erro ao analisar ${product.name}: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
    }
  },

  regenerateJob: async (productId, jobType) => {
    const product = get().products.find((p) => p.id === productId);
    if (!product?.detected || !product.file) return;

    if (jobType === 'video_review') {
      processVideoJob(productId, product.detected, product.model_preset, product.background_preset, set, get);
      return;
    }

    set((state) => ({
      products: state.products.map((p) =>
        p.id === productId ? updateJobInProduct(p, jobType, { status: 'generating', progress: 30 }) : p
      ),
    }));

    try {
      const result = await generateContent(
        jobType,
        product.detected,
        product.model_preset,
        product.background_preset,
        product.file
      );

      set((state) => ({
        products: state.products.map((p) =>
          p.id === productId
            ? updateJobInProduct(p, jobType, {
                status: 'done',
                progress: 100,
                result_url: result.image_url || p.image_url,
              })
            : p
        ),
      }));
      toast.success('Conteúdo regenerado com sucesso!');
    } catch (err) {
      set((state) => ({
        products: state.products.map((p) =>
          p.id === productId ? updateJobInProduct(p, jobType, { status: 'error', progress: 0 }) : p
        ),
      }));
      toast.error('Erro ao regenerar conteúdo');
    }
  },
}));
