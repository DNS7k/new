import React, { useState } from 'react';
import { Handle, Position } from '@xyflow/react';

interface PortHandleProps {
  type: 'source' | 'target';
  position: Position;
  id: string;
  tooltip: string;
  style?: React.CSSProperties;
}

const PortHandle: React.FC<PortHandleProps> = ({ type, position, id, tooltip, style }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Handle
        type={type}
        position={position}
        id={id}
        style={style}
        className={`!h-[10px] !w-[10px] !rounded-full !border-[1.5px] transition-colors ${
          hovered
            ? '!border-[var(--canvas-accent)] !bg-[var(--canvas-accent)]/30 cursor-crosshair'
            : '!border-[#3a3d4a] !bg-[#1a1d27]'
        }`}
      />
      {hovered && (
        <div
          className="pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-[#0f1117] px-2 py-1 text-[10px] font-medium text-[var(--canvas-accent)] shadow-lg border border-[#2a2d3a]"
          style={{
            ...(position === Position.Left
              ? { right: '100%', top: '50%', transform: 'translateY(-50%) translateX(-8px)' }
              : { left: '100%', top: '50%', transform: 'translateY(-50%) translateX(8px)' }),
            ...(style?.top ? { top: style.top } : {}),
          }}
        >
          {tooltip}
        </div>
      )}
    </div>
  );
};

export default PortHandle;
