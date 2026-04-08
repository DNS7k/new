import { Room } from '../../types'

interface RoomRectProps {
  room: Room
  mode: string
  isSelected: boolean
  onClick: () => void
  onDragStart?: (room: Room, e: React.MouseEvent) => void
  onResizeStart?: (room: Room, handle: string, e: React.MouseEvent) => void
}

export function RoomRect({ room, mode, isSelected, onClick, onDragStart, onResizeStart }: RoomRectProps) {
  const isDraggable = mode === 'edit-room'
  const handles = ['se', 'sw', 'ne', 'nw']

  const handlePos = (h: string) => ({
    x: h.includes('e') ? room.map_width - 5 : -5,
    y: h.includes('s') ? room.map_height - 5 : -5,
  })

  return (
    <g transform={`translate(${room.map_x}, ${room.map_y})`}>
      <rect
        width={room.map_width}
        height={room.map_height}
        fill={room.color}
        fillOpacity={0.6}
        stroke={isSelected ? '#3B82F6' : '#9CA3AF'}
        strokeWidth={isSelected ? 2 : 1}
        rx={4}
        style={{ cursor: isDraggable ? 'move' : 'default' }}
        onClick={(e) => { e.stopPropagation(); onClick() }}
        onMouseDown={(e) => { if (isDraggable) { e.stopPropagation(); onDragStart?.(room, e) } }}
      />
      <text
        x={room.map_width / 2}
        y={room.map_height / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={11}
        fontWeight={600}
        fill="#1F2937"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {room.name.length > 18 ? room.name.slice(0, 17) + '…' : room.name}
      </text>
      <text
        x={room.map_width / 2}
        y={room.map_height / 2 + 14}
        textAnchor="middle"
        fontSize={8}
        fill="#6B7280"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {room.floor}º andar
      </text>

      {isDraggable && handles.map((h) => {
        const pos = handlePos(h)
        return (
          <rect
            key={h}
            x={pos.x}
            y={pos.y}
            width={10}
            height={10}
            fill="#3B82F6"
            rx={2}
            style={{ cursor: `${h}-resize` }}
            onMouseDown={(e) => { e.stopPropagation(); onResizeStart?.(room, h, e) }}
          />
        )
      })}
    </g>
  )
}
