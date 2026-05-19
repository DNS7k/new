import React from 'react';
import { cn } from '@/lib/utils';

interface GenerateButtonProps {
  label: string;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

const GenerateButton: React.FC<GenerateButtonProps> = ({
  label,
  loading,
  disabled,
  onClick,
  variant = 'primary',
}) => {
  if (variant === 'secondary') {
    return (
      <button
        onClick={onClick}
        disabled={disabled || loading}
        className="mt-1 w-full rounded-md border border-[#2a2d3a] bg-transparent px-2 py-1 text-[10px] text-[#888] transition-colors hover:border-[#4a4d6a] hover:text-[#bbb] disabled:opacity-40"
      >
        {label}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'mt-2 w-full rounded-md px-2 py-[7px] text-[11px] font-bold tracking-wide transition-colors',
        loading
          ? 'cursor-default bg-[#2a2d3a] text-[#666]'
          : 'bg-[var(--canvas-accent)] text-[#0f1117] hover:bg-[#d4ff70] disabled:cursor-not-allowed disabled:opacity-40'
      )}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#666] border-t-[var(--canvas-accent)]" />
          Gerando...
        </span>
      ) : (
        label
      )}
    </button>
  );
};

export default GenerateButton;
