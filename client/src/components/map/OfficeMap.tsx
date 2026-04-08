import { useRef, useState, useCallback, useEffect, MouseEvent } from 'react'
import { Room, NetworkPort } from '../../types'
import { RoomRect } from './RoomRect'
import { PortMarker } from './PortMarker'
import { PortTooltip } from './PortTooltip'
import { roomsApi } from '../../api/rooms'
import { networkPortsApi } from '../../api/networkPorts'

type MapMode = 'view' | 'add-port' | 'move-port' | 'edit-room' | 'add-room'

interface OfficeMapProps {
  rooms: Room[]
  ports: NetworkPort[]
  availableSlots: number
  mode: MapMode
  floor: number
  selectedPortId: number | null
  onPortSelect: (id: number | null) => void
  onRefresh: () => void
  onNewPort?: (room: Room, x: number, y: number) => void
  onNewRoom?: (x: number, y: number, w: number, h: number) => void
}

const VIEW_WIDTH = 1200
const VIEW_HEIGHT = 800

function hitTestRoom(rooms: Room[], svgX: number, svgY: number): Room | null {
  for (const room of rooms) {
    if (
      svgX >= room.map_x && svgX <= room.map_x + room.map_width &&
      svgY >= room.map_y && svgY <= room.map_y + room.map_height
    ) {
      return room
    }
  }
  return null
}

export function OfficeMap({
  rooms, ports, availableSlots, mode, floor, selectedPortId,
  onPortSelect, onRefresh, onNewPort, onNewRoom,
}: OfficeMapProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [tooltip, setTooltip] = useState<{ port: NetworkPort; x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState<{ type: 'pan' | 'port' | 'room' | 'resize' | 'new-room'; startX: number; startY: number; id?: number; handle?: string; origX?: number; origY?: number; origW?: number; origH?: number } | null>(null)
  const [newRoom, setNewRoom] = useState<{ x: number; y: number; w: number; h: number } | null>(null)

  // Convert client coordinates to SVG coordinate space
  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const rect = svg.getBoundingClientRect()
    const scaleX = VIEW_WIDTH / rect.width
    const scaleY = VIEW_HEIGHT / rect.height
    const x = ((clientX - rect.left) * scaleX - pan.x) / zoom
    const y = ((clientY - rect.top) * scaleY - pan.y) / zoom
    return { x, y }
  }, [pan, zoom])

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setZoom((z) => Math.min(4, Math.max(0.3, z * delta)))
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  const handleSvgMouseDown = (e: MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    const { x, y } = clientToSvg(e.clientX, e.clientY)

    if (mode === 'add-room') {
      setDragging({ type: 'new-room', startX: x, startY: y, origX: x, origY: y })
      setNewRoom({ x, y, w: 0, h: 0 })
      return
    }

    if (mode === 'view' || mode === 'add-port' || mode === 'move-port' || mode === 'edit-room') {
      setDragging({ type: 'pan', startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y })
    }
  }

  const handleSvgMouseMove = useCallback((e: MouseEvent<SVGSVGElement>) => {
    if (!dragging) return
    const { x, y } = clientToSvg(e.clientX, e.clientY)

    if (dragging.type === 'pan') {
      const dx = (e.clientX - dragging.startX) * (VIEW_WIDTH / (svgRef.current?.getBoundingClientRect().width || VIEW_WIDTH))
      const dy = (e.clientY - dragging.startY) * (VIEW_HEIGHT / (svgRef.current?.getBoundingClientRect().height || VIEW_HEIGHT))
      setPan({ x: (dragging.origX ?? 0) + dx, y: (dragging.origY ?? 0) + dy })
      return
    }

    if (dragging.type === 'new-room') {
      const w = x - (dragging.origX ?? 0)
      const h = y - (dragging.origY ?? 0)
      setNewRoom({
        x: w >= 0 ? (dragging.origX ?? 0) : x,
        y: h >= 0 ? (dragging.origY ?? 0) : y,
        w: Math.abs(w),
        h: Math.abs(h),
      })
      return
    }

    if (dragging.type === 'port' && dragging.id != null) {
      // Live update position in DOM for visual feedback only; commit on mouseup
      return
    }

    if (dragging.type === 'room' && dragging.id != null) {
      const dx = x - dragging.startX
      const dy = y - dragging.startY
      // We update the rooms array optimistically for visual feedback
      rooms.forEach((r) => {
        if (r.id === dragging.id) {
          r.map_x = (dragging.origX ?? 0) + dx
          r.map_y = (dragging.origY ?? 0) + dy
        }
      })
      return
    }

    if (dragging.type === 'resize' && dragging.id != null) {
      const dx = x - dragging.startX
      const dy = y - dragging.startY
      rooms.forEach((r) => {
        if (r.id === dragging.id) {
          const h = dragging.handle ?? 'se'
          if (h.includes('e')) r.map_width = Math.max(40, (dragging.origW ?? 100) + dx)
          if (h.includes('s')) r.map_height = Math.max(30, (dragging.origH ?? 80) + dy)
          if (h.includes('w')) { r.map_x = (dragging.origX ?? 0) + dx; r.map_width = Math.max(40, (dragging.origW ?? 100) - dx) }
          if (h.includes('n')) { r.map_y = (dragging.origY ?? 0) + dy; r.map_height = Math.max(30, (dragging.origH ?? 80) - dy) }
        }
      })
    }
  }, [dragging, clientToSvg, rooms])

  const handleSvgMouseUp = useCallback(async (e: MouseEvent<SVGSVGElement>) => {
    if (!dragging) return
    const { x, y } = clientToSvg(e.clientX, e.clientY)

    if (dragging.type === 'new-room' && newRoom && newRoom.w > 20 && newRoom.h > 20) {
      onNewRoom?.(newRoom.x, newRoom.y, newRoom.w, newRoom.h)
      setNewRoom(null)
    } else {
      setNewRoom(null)
    }

    if (dragging.type === 'port' && dragging.id != null) {
      await networkPortsApi.updatePosition(dragging.id, x, y)
      onRefresh()
    }

    if (dragging.type === 'room' && dragging.id != null) {
      const room = rooms.find((r) => r.id === dragging.id)
      if (room) {
        await roomsApi.update(dragging.id, room)
        onRefresh()
      }
    }

    if (dragging.type === 'resize' && dragging.id != null) {
      const room = rooms.find((r) => r.id === dragging.id)
      if (room) {
        await roomsApi.update(dragging.id, room)
        onRefresh()
      }
    }

    setDragging(null)
  }, [dragging, newRoom, clientToSvg, rooms, onRefresh, onNewRoom])

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    if (mode === 'add-port') {
      const { x, y } = clientToSvg(e.clientX, e.clientY)
      const room = hitTestRoom(rooms, x, y)
      if (room) {
        onNewPort?.(room, x, y)
      }
    }
    if (mode === 'view') {
      onPortSelect(null)
    }
  }

  const handlePortDragStart = (port: NetworkPort, e: React.MouseEvent) => {
    const { x, y } = clientToSvg(e.clientX, e.clientY)
    setDragging({ type: 'port', startX: x, startY: y, id: port.id, origX: port.map_x, origY: port.map_y })
  }

  const handleRoomDragStart = (room: Room, e: React.MouseEvent) => {
    const { x, y } = clientToSvg(e.clientX, e.clientY)
    setDragging({ type: 'room', startX: x, startY: y, id: room.id, origX: room.map_x, origY: room.map_y })
  }

  const handleResizeStart = (room: Room, handle: string, e: React.MouseEvent) => {
    const { x, y } = clientToSvg(e.clientX, e.clientY)
    setDragging({ type: 'resize', startX: x, startY: y, id: room.id, handle, origX: room.map_x, origY: room.map_y, origW: room.map_width, origH: room.map_height })
  }

  const filteredRooms = rooms.filter((r) => r.floor === floor)
  const filteredPorts = ports.filter((p) => p.floor === floor)

  const cursorStyle = mode === 'add-port' || mode === 'add-room' ? 'crosshair' : mode === 'move-port' ? 'default' : 'grab'

  return (
    <div className="relative flex-1 overflow-hidden bg-gray-200">
      <svg
        ref={svgRef}
        className="w-full h-full"
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        style={{ cursor: dragging?.type === 'pan' ? 'grabbing' : cursorStyle }}
        onMouseDown={handleSvgMouseDown}
        onMouseMove={handleSvgMouseMove}
        onMouseUp={handleSvgMouseUp}
        onMouseLeave={() => { setDragging(null); setTooltip(null) }}
        onClick={handleSvgClick}
      >
        {/* Background grid */}
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#d1d5db" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="url(#grid)" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Rooms */}
          {filteredRooms.map((room) => (
            <RoomRect
              key={room.id}
              room={room}
              mode={mode}
              isSelected={false}
              onClick={() => {}}
              onDragStart={handleRoomDragStart}
              onResizeStart={handleResizeStart}
            />
          ))}

          {/* Ports */}
          {filteredPorts.map((port) => (
            <PortMarker
              key={port.id}
              port={port}
              availableSlots={availableSlots}
              isSelected={selectedPortId === port.id}
              mode={mode}
              onClick={() => onPortSelect(selectedPortId === port.id ? null : port.id)}
              onHover={(p, x, y) => setTooltip(p ? { port: p, x, y } : null)}
              onDragStart={handlePortDragStart}
            />
          ))}

          {/* New room preview */}
          {newRoom && newRoom.w > 5 && newRoom.h > 5 && (
            <rect
              x={newRoom.x} y={newRoom.y}
              width={newRoom.w} height={newRoom.h}
              fill="#DBEAFE" fillOpacity={0.5}
              stroke="#3B82F6" strokeWidth={2} strokeDasharray="6,3" rx={4}
            />
          )}
        </g>

        {/* Legend */}
        <g transform="translate(10, 10)">
          {[
            { color: '#22C55E', label: 'Conectada' },
            { color: '#3B82F6', label: 'Livre (sw disponível)' },
            { color: '#EF4444', label: 'Livre (sem switch)' },
            { color: '#EAB308', label: 'Reservada' },
            { color: '#9CA3AF', label: 'Desabilitada' },
          ].map((item, i) => (
            <g key={item.label} transform={`translate(0, ${i * 18})`}>
              <circle cx={7} cy={7} r={6} fill={item.color} />
              <text x={17} y={11} fontSize={9} fill="#374151">{item.label}</text>
            </g>
          ))}
        </g>
      </svg>

      {tooltip && !dragging && (
        <PortTooltip port={tooltip.port} x={tooltip.x} y={tooltip.y} availableSlots={availableSlots} />
      )}
    </div>
  )
}
