import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Room, NetworkPort } from '../types'
import { roomsApi } from '../api/rooms'
import { networkPortsApi } from '../api/networkPorts'
import { OfficeMap } from '../components/map/OfficeMap'
import { MapToolbar, useFloors } from '../components/map/MapToolbar'
import { PortSidebar } from '../components/map/PortSidebar'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

type MapMode = 'view' | 'add-port' | 'move-port' | 'edit-room' | 'add-room'

// Inline port form for add-port mode
function QuickPortForm({ room, mapX, mapY, onSave, onClose }: {
  room: Room; mapX: number; mapY: number; onSave: () => void; onClose: () => void
}) {
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (!label.trim()) { setError('Etiqueta é obrigatória'); return }
    setLoading(true)
    try {
      await networkPortsApi.create({ room_id: room.id, label, description: description || undefined, map_x: mapX, map_y: mapY })
      toast('Porta adicionada', 'success')
      onSave()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Erro ao criar porta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Sala: <strong>{room.name}</strong> · Posição: ({Math.round(mapX)}, {Math.round(mapY)})</p>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Etiqueta *</label>
        <input autoFocus className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={label} onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Ex: TI-01" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
        <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancelar</button>
        <button onClick={handleSubmit} disabled={loading}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Salvando...' : 'Adicionar Porta'}
        </button>
      </div>
    </div>
  )
}

// Inline room form for add-room mode
function QuickRoomForm({ mapX, mapY, mapW, mapH, onSave, onClose }: {
  mapX: number; mapY: number; mapW: number; mapH: number; onSave: () => void; onClose: () => void
}) {
  const [name, setName] = useState('')
  const [floor, setFloor] = useState(1)
  const [color, setColor] = useState('#DBEAFE')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const COLORS = ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#CFFAFE', '#FEE2E2', '#E5E7EB']

  const handleSubmit = async () => {
    if (!name.trim()) { setError('Nome é obrigatório'); return }
    setLoading(true)
    try {
      await roomsApi.create({ name, floor, color, map_x: mapX, map_y: mapY, map_width: mapW, map_height: mapH })
      toast('Sala adicionada', 'success')
      onSave()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Erro ao criar sala')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Dimensões: {Math.round(mapW)} × {Math.round(mapH)} px</p>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Sala *</label>
        <input autoFocus className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={name} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Ex: Sala de TI" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Andar</label>
        <input type="number" min={1} max={99}
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={floor} onChange={(e) => setFloor(parseInt(e.target.value))} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Cor</label>
        <div className="flex gap-2 flex-wrap">
          {COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)} style={{ backgroundColor: c }}
              className={`w-7 h-7 rounded-full border-2 ${color === c ? 'border-blue-600 scale-110' : 'border-transparent'}`} />
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancelar</button>
        <button onClick={handleSubmit} disabled={loading}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Salvando...' : 'Adicionar Sala'}
        </button>
      </div>
    </div>
  )
}

export function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [rooms, setRooms] = useState<Room[]>([])
  const [ports, setPorts] = useState<NetworkPort[]>([])
  const [availableSlots, setAvailableSlots] = useState(0)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<MapMode>('view')
  const [selectedPortId, setSelectedPortId] = useState<number | null>(null)
  const [newPortModal, setNewPortModal] = useState<{ room: Room; x: number; y: number } | null>(null)
  const [newRoomModal, setNewRoomModal] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const floors = useFloors()
  const floor = parseInt(searchParams.get('floor') || '1')

  const load = useCallback(async () => {
    setLoading(true)
    const [r, p] = await Promise.all([roomsApi.list(), networkPortsApi.list()])
    setRooms(r.data.data)
    setPorts(p.data.data)
    setAvailableSlots(p.data.meta.available_switch_slots)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const setFloor = (f: number) => setSearchParams({ floor: String(f) })

  const selectedPort = selectedPortId ? ports.find((p) => p.id === selectedPortId) ?? null : null

  const modeHints: Record<MapMode, string> = {
    'view': 'Clique em uma porta para ver detalhes',
    'add-port': 'Clique dentro de uma sala para adicionar uma porta',
    'move-port': 'Arraste as portas para reposicioná-las',
    'edit-room': 'Arraste salas para mover · Arraste os cantos para redimensionar',
    'add-room': 'Clique e arraste para desenhar uma nova sala',
  }

  if (loading) return <div className="flex-1"><PageSpinner /></div>

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] -m-6">
      <MapToolbar
        mode={mode}
        floor={floor}
        floors={floors.length > 0 ? floors : [1]}
        onModeChange={setMode}
        onFloorChange={setFloor}
        onZoomIn={() => {}}
        onZoomOut={() => {}}
        onCenter={() => {}}
      />

      <div className="flex items-center px-4 py-1.5 bg-blue-50 border-b text-xs text-blue-700">
        <span className="mr-2">💡</span>{modeHints[mode]}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <OfficeMap
          rooms={rooms}
          ports={ports}
          availableSlots={availableSlots}
          mode={mode}
          floor={floor}
          selectedPortId={selectedPortId}
          onPortSelect={setSelectedPortId}
          onRefresh={load}
          onNewPort={(room, x, y) => setNewPortModal({ room, x, y })}
          onNewRoom={(x, y, w, h) => setNewRoomModal({ x, y, w, h })}
        />

        {selectedPort && (
          <PortSidebar
            port={selectedPort}
            availableSlots={availableSlots}
            onClose={() => setSelectedPortId(null)}
            onRefresh={load}
          />
        )}
      </div>

      <Modal isOpen={!!newPortModal} onClose={() => setNewPortModal(null)} title="Nova Porta de Rede" size="sm">
        {newPortModal && (
          <QuickPortForm
            room={newPortModal.room}
            mapX={newPortModal.x}
            mapY={newPortModal.y}
            onClose={() => setNewPortModal(null)}
            onSave={() => { setNewPortModal(null); load() }}
          />
        )}
      </Modal>

      <Modal isOpen={!!newRoomModal} onClose={() => setNewRoomModal(null)} title="Nova Sala" size="sm">
        {newRoomModal && (
          <QuickRoomForm
            mapX={newRoomModal.x} mapY={newRoomModal.y}
            mapW={newRoomModal.w} mapH={newRoomModal.h}
            onClose={() => setNewRoomModal(null)}
            onSave={() => { setNewRoomModal(null); load() }}
          />
        )}
      </Modal>
    </div>
  )
}
