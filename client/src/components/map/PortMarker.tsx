import { NetworkPort } from '../../types'

interface PortMarkerProps {
  port: NetworkPort
  availableSlots: number
  isSelected: boolean
  mode: string
  onClick: () => void
  onHover: (port: NetworkPort | null, x: number, y: number) => void
  onDragStart?: (port: NetworkPort, e: React.MouseEvent) => void
}

export function getPortColor(port: NetworkPort, availableSlots: number): string {
  if (port.status === 'connected') return '#22C55E'
  if (port.status === 'free') return availableSlots === 0 ? '#EF4444' : '#3B82F6'
  if (port.status === 'reserved') return '#EAB308'
  return '#9CA3AF'
}

export function PortMarker({ port, availableSlots, isSelected, mode, onClick, onHover, onDragStart }: PortMarkerProps) {
  const color = getPortColor(port, availableSlots)
  const isDraggable = mode === 'move-port'

  return (
    <g
      transform={`translate(${port.map_x}, ${port.map_y})`}
      style={{ cursor: isDraggable ? 'grab' : mode === 'view' ? 'pointer' : 'crosshair' }}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      onMouseEnter={(e) => onHover(port, e.clientX, e.clientY)}
      onMouseLeave={() => onHover(null, 0, 0)}
      onMouseDown={(e) => { if (isDraggable) { e.stopPropagation(); onDragStart?.(port, e) } }}
    >
      <circle r={9} fill={color} stroke={isSelected ? '#1E3A5F' : 'white'} strokeWidth={isSelected ? 3 : 2} />
      <text
        x={0}
        y={20}
        textAnchor="middle"
        fontSize={7}
        fill="#374151"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {port.label.length > 8 ? port.label.slice(0, 7) + '…' : port.label}
      </text>
    </g>
  )
}
