import { useEffect, useState } from 'react'
import { roomsApi } from '../../api/rooms'

type MapMode = 'view' | 'add-port' | 'move-port' | 'edit-room' | 'add-room'

interface MapToolbarProps {
  mode: MapMode
  floor: number
  floors: number[]
  onModeChange: (m: MapMode) => void
  onFloorChange: (f: number) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onCenter: () => void
}

const MODES: { mode: MapMode; icon: string; label: string }[] = [
  { mode: 'view',      icon: '👁',  label: 'Visualizar' },
  { mode: 'add-port',  icon: '🔌',  label: 'Adicionar Porta' },
  { mode: 'move-port', icon: '✥',   label: 'Mover Porta' },
  { mode: 'edit-room', icon: '✏️',  label: 'Editar Sala' },
  { mode: 'add-room',  icon: '➕',  label: 'Adicionar Sala' },
]

export function MapToolbar({ mode, floor, floors, onModeChange, onFloorChange, onZoomIn, onZoomOut, onCenter }: MapToolbarProps) {
  return (
    <div className="flex items-center gap-2 p-2 bg-white border-b shadow-sm flex-wrap">
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
        {MODES.map((m) => (
          <button
            key={m.mode}
            onClick={() => onModeChange(m.mode)}
            title={m.label}
            className={`px-3 py-1.5 rounded text-sm transition-colors ${
              mode === m.mode ? 'bg-white shadow text-blue-700 font-medium' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span className="mr-1">{m.icon}</span>
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 ml-2">
        <span className="text-xs text-gray-500">Andar:</span>
        <select
          value={floor}
          onChange={(e) => onFloorChange(parseInt(e.target.value))}
          className="border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {floors.map((f) => <option key={f} value={f}>{f}º</option>)}
        </select>
      </div>

      <div className="flex items-center gap-1 ml-auto">
        <button onClick={onZoomOut} className="w-7 h-7 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 text-sm">−</button>
        <button onClick={onZoomIn}  className="w-7 h-7 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 text-sm">+</button>
        <button onClick={onCenter}  className="px-2 h-7 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 text-xs">Centralizar</button>
      </div>
    </div>
  )
}

export function useFloors() {
  const [floors, setFloors] = useState<number[]>([1])
  useEffect(() => {
    roomsApi.list().then((r) => {
      const unique = [...new Set(r.data.data.map((room) => room.floor))].sort()
      setFloors(unique.length > 0 ? unique : [1])
    })
  }, [])
  return floors
}
