import React from 'react';
import { User, ShoppingBag, Image as ImageIcon, Film } from 'lucide-react';
import { useCanvasStore } from '@/store/useCanvasStore';
import { haptic } from '@/lib/haptics';

const items = [
  { type: 'avatarNode', label: 'Avatar', icon: User },
  { type: 'produtoNode', label: 'Produto', icon: ShoppingBag },
  { type: 'gerarImagemNode', label: 'Imagem', icon: ImageIcon },
  { type: 'gerarVideoNode', label: 'Vídeo', icon: Film },
] as const;

const MobileCreationBar: React.FC = () => {
  const requestCreateNode = useCanvasStore((s) => s.requestCreateNode);

  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-stretch justify-around gap-1 border-t border-[var(--canvas-border)] bg-[var(--canvas-card)]/95 backdrop-blur px-2 pt-1.5"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)' }}
    >
      {items.map((item) => (
        <button
          key={item.type}
          onClick={() => {
            haptic('medium');
            requestCreateNode(item.type);
          }}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[var(--canvas-accent)] active:bg-[var(--canvas-pill)] active:scale-95 transition-transform"
          aria-label={`Criar ${item.label}`}
        >
          <item.icon className="h-5 w-5" />
          <span className="text-[10px] font-medium">{item.label}</span>
        </button>
      ))}
    </div>
  );
};

export default MobileCreationBar;
