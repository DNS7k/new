import React from 'react';
import { cn } from '@/lib/utils';

interface TagRowProps {
  tags: string[];
  activeTags: string[];
  onToggle: (tag: string) => void;
}

const TagRow: React.FC<TagRowProps> = ({ tags, activeTags, onToggle }) => (
  <div className="flex flex-wrap gap-1">
    {tags.map((tag) => (
      <button
        key={tag}
        onClick={() => onToggle(tag)}
        className={cn(
          'rounded border px-1.5 py-0.5 text-[9px] transition-colors',
          activeTags.includes(tag)
            ? 'border-[var(--canvas-accent)] bg-[#2a1525] text-[var(--canvas-accent)]'
            : 'border-[#3a3d4a] bg-[#23263a] text-[#888] hover:border-[#4a4d6a]'
        )}
      >
        {tag}
      </button>
    ))}
  </div>
);

export default TagRow;
