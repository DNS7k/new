import { Upload, Image, Film, LayoutGrid, Settings, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AppSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const navItems = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'queue', label: 'Fila', icon: Sparkles },
  { id: 'gallery', label: 'Galeria', icon: LayoutGrid },
  { id: 'images', label: 'Imagens', icon: Image },
  { id: 'videos', label: 'Vídeos', icon: Film },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

const AppSidebar = ({ activeTab, onTabChange }: AppSidebarProps) => {
  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-2 border-b border-border px-6 py-5">
        <Sparkles className="h-6 w-6 text-accent" />
        <h1 className="font-display text-xl font-semibold tracking-tight text-sidebar-foreground">
          FashionAI
        </h1>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              activeTab === item.id
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="border-t border-border px-4 py-4">
        <div className="rounded-lg bg-accent/10 px-3 py-3">
          <p className="text-xs font-medium text-accent">Plano Pro</p>
          <p className="mt-1 text-xs text-muted-foreground">247 créditos restantes</p>
          <div className="mt-2 h-1.5 rounded-full bg-muted">
            <div className="h-full w-3/4 rounded-full bg-accent" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
