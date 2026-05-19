import React, { useState, useRef, useEffect } from 'react';

interface SelectPillProps {
  value: string;
  options: string[];
  onChange: (val: string) => void;
  label?: string;
}

const SelectPill: React.FC<SelectPillProps> = ({ value, options, onChange, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as HTMLElement)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="flex items-center justify-between text-[10px] text-[#888]">
      {label && <span>{label}</span>}
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1 rounded border border-[#3a3d4a] bg-[#23263a] px-2 py-0.5 text-[10px] text-[#aaa] hover:border-[var(--canvas-accent)] hover:text-[var(--canvas-accent)] transition-colors"
        >
          {value} <span className="text-[8px]">▾</span>
        </button>
        {open && (
          <div className="absolute right-0 top-full z-50 mt-1 min-w-[120px] rounded-md border border-[#3a3d4a] bg-[#1a1d27] py-1 shadow-lg">
            {options.map((opt) => (
              <button
                key={opt}
                onClick={() => { onChange(opt); setOpen(false); }}
                className={`block w-full px-3 py-1 text-left text-[10px] hover:bg-[#23263a] hover:text-[var(--canvas-accent)] ${opt === value ? 'text-[var(--canvas-accent)]' : 'text-[#aaa]'}`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SelectPill;
