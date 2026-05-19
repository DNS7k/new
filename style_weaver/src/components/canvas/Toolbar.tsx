import React from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import logo from '@/assets/logo.png';

const Toolbar: React.FC = () => {
  const { activeTab, setActiveTab } = useCanvasStore();

  return (
    <div className="flex items-center gap-2 sm:gap-3 border-b border-[var(--canvas-border)] bg-[var(--canvas-card)] px-2 sm:px-4 py-2 sm:py-2.5 overflow-x-auto">
      <img src={logo} alt="Fashion AI Studio" className="h-6 w-6 shrink-0" />
      <span className="hidden sm:inline text-[13px] font-semibold tracking-wide text-[var(--canvas-accent)] whitespace-nowrap">
        Fashion AI Studio
      </span>
      <div className="hidden sm:block h-5 w-px bg-[var(--canvas-border)]" />

      <div className="flex items-center gap-1 sm:gap-2">
        {(['canvas', 'gallery', 'batch'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-md px-2.5 py-1 text-[11px] transition-colors whitespace-nowrap ${
              activeTab === tab
                ? 'bg-[var(--canvas-pill)] text-[var(--canvas-accent)] border border-[var(--canvas-pill-border)]'
                : 'text-[#888] hover:bg-[var(--canvas-pill)] hover:text-white border border-transparent'
            }`}
          >
            {tab === 'canvas' ? 'Canvas' : tab === 'gallery' ? 'Galeria' : 'Batch'}
          </button>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline rounded-full border border-[var(--canvas-pill-border)] bg-[var(--canvas-pill)] px-2.5 py-1 text-[11px] text-[var(--canvas-accent)]">
          ∞ ilimitado
        </span>
        <button className="rounded-md border border-[var(--canvas-pill-border)] bg-[var(--canvas-pill)] px-2.5 py-1 text-[11px] text-white hover:bg-[var(--canvas-border)] whitespace-nowrap">
          + Novo
        </button>
      </div>
    </div>
  );
};

export default Toolbar;
