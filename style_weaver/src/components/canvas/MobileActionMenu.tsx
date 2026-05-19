import React from 'react';
import { Menu, Undo2, Crosshair, Copy, Trash2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import { haptic } from '@/lib/haptics';

interface MobileActionMenuProps {
  onUndo: () => void;
  onCenter: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  selectedCount: number;
}

const MobileActionMenu: React.FC<MobileActionMenuProps> = ({
  onUndo,
  onCenter,
  onDuplicate,
  onDelete,
  selectedCount,
}) => {
  const hasSelection = selectedCount > 0;

  const actions = [
    {
      label: 'Desfazer',
      icon: Undo2,
      onClick: () => { haptic('medium'); onUndo(); },
      disabled: false,
      hint: 'Reverte a última ação',
    },
    {
      label: 'Centralizar',
      icon: Crosshair,
      onClick: () => { haptic('light'); onCenter(); },
      disabled: false,
      hint: 'Reenquadra o canvas',
    },
    {
      label: 'Duplicar',
      icon: Copy,
      onClick: () => { haptic('medium'); onDuplicate(); },
      disabled: !hasSelection,
      hint: hasSelection ? `Copia ${selectedCount} node(s)` : 'Selecione um node primeiro',
    },
    {
      label: 'Excluir',
      icon: Trash2,
      onClick: () => { haptic('error'); onDelete(); },
      disabled: !hasSelection,
      hint: hasSelection ? `Remove ${selectedCount} node(s)` : 'Selecione um node primeiro',
      destructive: true,
    },
  ];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          aria-label="Abrir menu de ações"
          onClick={() => haptic('light')}
          className="md:hidden fixed right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--canvas-pill)] border border-[var(--canvas-pill-border)] text-[var(--canvas-accent)] shadow-lg active:scale-95 transition-transform"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 68px)' }}
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="bg-[var(--canvas-card)] border-t border-[var(--canvas-border)] text-white rounded-t-2xl pb-6"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="text-[var(--canvas-accent)] text-sm font-semibold">
            Ações rápidas
          </SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {actions.map((action) => (
            <SheetClose asChild key={action.label}>
              <button
                onClick={action.onClick}
                disabled={action.disabled}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-4 transition-colors ${
                  action.disabled
                    ? 'border-[var(--canvas-border)] bg-transparent text-[#555] opacity-50'
                    : action.destructive
                    ? 'border-red-500/30 bg-red-500/10 text-red-400 active:bg-red-500/20'
                    : 'border-[var(--canvas-pill-border)] bg-[var(--canvas-pill)] text-white active:bg-[var(--canvas-border)]'
                }`}
              >
                <action.icon className="h-5 w-5" />
                <span className="text-xs font-medium">{action.label}</span>
                <span className="text-[10px] text-[#888] text-center leading-tight">
                  {action.hint}
                </span>
              </button>
            </SheetClose>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MobileActionMenu;
