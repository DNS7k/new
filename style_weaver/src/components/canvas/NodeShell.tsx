import React from 'react';
import { cn } from '@/lib/utils';

interface NodeShellProps {
  icon: string;
  iconBg: string;
  title: string;
  isActive?: boolean;
  isGenerating?: boolean;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  width?: number;
}

const NodeShell: React.FC<NodeShellProps> = ({
  icon,
  iconBg,
  title,
  isActive,
  isGenerating,
  headerRight,
  children,
  width = 180,
}) => {
  return (
    <div
      className={cn(
        'rounded-[10px] border border-[#2a2d3a] bg-[#1a1d27] overflow-hidden transition-colors',
        isActive && 'border-[var(--canvas-accent)]',
        isGenerating && 'node-generating'
      )}
      style={{ width }}
    >
      <div className="flex items-center gap-1.5 border-b border-[#2a2d3a] px-3 py-2">
        <div
          className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] text-[10px]"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        <span className="text-[11px] font-semibold text-[#ddd]">{title}</span>
        {headerRight && <div className="ml-auto flex gap-1">{headerRight}</div>}
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
};

export default NodeShell;
