import { useEffect, useState, useCallback } from 'react'
import { networkPortsApi } from '../api/networkPorts'
import { connectionsApi } from '../api/connections'
import { roomsApi } from '../api/rooms'
import { switchesApi } from '../api/switches'
import { NetworkPort, Room, Switch, SwitchPort } from '../types'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

const STATUSES = [
  { value: '', label: 'Todos os status' },
  { value: 'connected', label: 'Conectadas' },
  { value: 'free', label: 'Livres' },
  { value: 'reserved', label: 'Reservadas' },
  { value: 'disabled', label: 'Desabilitadas' },
]

function PortForm({
  port,
  rooms,
  onSave,
  onClose,
}: {
  port?: NetworkPort
  rooms: Room[]
  onSave: () => void
  onClose: () => void
}) {
  const [form, setForm] = useState({
    room_id: port?.room_id?.toString() || '',
    label: port?.label || '',
    description: port?.description || '',
    status: port?.status || 'free',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.room_id || !form.label.trim()) { setError('Sala e etiqueta são obrigatórios'); return }
    setLoading(true)
    try {
      if (port) {
        await networkPortsApi.update(port.id, { ...form, room_id: parseInt(form.room_id) })
        toast('Porta atualizada', 'success')
      } else {
        await networkPortsApi.create({ ...form, room_id: parseInt(form.room_id), label: form.label })
        toast('Porta criada', 'success')
      }
      onSave()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Sala *</label>
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.room_id} onChange={(e) => set('room_id', e.target.value)}>
            <option value="">— Selecione —</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.floor}º)</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Etiqueta *</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.label} onChange={(e) => set('label', e.target.value)} placeholder="Ex: TI-01" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="free">Livre</option>
            <option value="reserved">Reservada</option>
            <option value="disabled">Desabilitada</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.description} onChange={(e) => set('description', e.target.value)} />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancelar</button>
        <button onClick={handleSubmit} disabled={loading}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </div>
  )
}

function ConnectForm({ port, onSave, onClose }: { port: NetworkPort; onSave: () => void; onClose: () => void }) {
  const [switches, setSwitches] = useState<Switch[]>([])
  const [switchPorts, setSwitchPorts] = useState<SwitchPort[]>([])
  const [form, setForm] = useState({ switch_id: '', switch_port_id: '', cable_label: '', notes: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => { switchesApi.list().then((r) => setSwitches(r.data.data)) }, [])

  useEffect(() => {
    if (!form.switch_id) { setSwitchPorts([]); return }
    switchesApi.getPorts(parseInt(form.switch_id))
      .then((r) => setSwitchPorts(r.data.data.filter((p) => p.status === 'available')))
  }, [form.switch_id])

  const handleSubmit = async () => {
    if (!form.switch_port_id) { setError('Selecione a porta do switch'); return }
    setLoading(true)
    try {
      await connectionsApi.create({
        network_port_id: port.id,
        switch_port_id: parseInt(form.switch_port_id),
        cable_label: form.cable_label || undefined,
        notes: form.notes || undefined,
      })
      toast('Porta conectada', 'success')
      onSave()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Erro ao conectar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Conectando porta: <strong>{port.label}</strong> ({port.room_name})</p>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Switch *</label>
        <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.switch_id} onChange={(e) => { set('switch_id', e.target.value); set('switch_port_id', '') }}>
          <option value="">— Selecione o switch —</option>
          {switches.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.available_ports ?? 0} livres)</option>)}
        </select>
      </div>
      {form.switch_id && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Porta do Switch *</label>
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.switch_port_id} onChange={(e) => set('switch_port_id', e.target.value)}>
            <option value="">— Selecione —</option>
            {switchPorts.map((p) => <option key={p.id} value={p.id}>Porta {p.port_number}</option>)}
          </select>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Etiqueta do Cabo</label>
        <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.cable_label} onChange={(e) => set('cable_label', e.target.value)} placeholder="Ex: CAB-001" />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancelar</button>
        <button onClick={handleSubmit} disabled={loading}
          className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
          {loading ? 'Conectando...' : 'Conectar'}
        </button>
      </div>
    </div>
  )
}

export function PortsTablePage() {
  const [ports, setPorts] = useState<NetworkPort[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [availableSlots, setAvailableSlots] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ room_id: '', status: '', search: '' })
  const [modal, setModal] = useState<{ type: 'edit' | 'add' | 'connect' | null; port?: NetworkPort }>({ type: null })
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; port?: NetworkPort }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const load = useCallback(() => {
    setLoading(true)
    const params = {
      room_id: filters.room_id ? parseInt(filters.room_id) : undefined,
      status: filters.status || undefined,
      search: filters.search || undefined,
    }
    Promise.all([networkPortsApi.list(params), roomsApi.list()])
      .then(([p, r]) => {
        setPorts(p.data.data)
        setAvailableSlots(p.data.meta.available_switch_slots)
        setRooms(r.data.data)
      })
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { load() }, [load])

  const handleDisconnect = async (port: NetworkPort) => {
    if (!port.connection_id) return
    try {
      await connectionsApi.delete(port.connection_id)
      toast('Porta desconectada', 'success')
      load()
    } catch {
      toast('Erro ao desconectar', 'error')
    }
  }

  const handleDelete = async () => {
    if (!deleteDialog.port) return
    setDeleting(true)
    try {
      await networkPortsApi.delete(deleteDialog.port.id)
      toast('Porta excluída', 'success')
      setDeleteDialog({ open: false })
      load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast(msg || 'Erro ao excluir', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const setFilter = (k: string, v: string) => setFilters((f) => ({ ...f, [k]: v }))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Portas de Rede</h1>
        <button onClick={() => setModal({ type: 'add' })}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
          + Nova Porta
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-4 flex gap-3 flex-wrap">
        <input
          className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por etiqueta..."
          value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)}
        />
        <select className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={filters.room_id} onChange={(e) => setFilter('room_id', e.target.value)}>
          <option value="">Todas as salas</option>
          {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {(filters.room_id || filters.status || filters.search) && (
          <button onClick={() => setFilters({ room_id: '', status: '', search: '' })}
            className="text-sm text-gray-500 hover:text-gray-700 px-2">✕ Limpar</button>
        )}
      </div>

      {loading ? <PageSpinner /> : ports.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🔌</div>
          <p>Nenhuma porta encontrada</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Etiqueta</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Sala</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Status</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Switch</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Porta SW</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Cabo</th>
                <th className="w-36"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {ports.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.label}</td>
                  <td className="px-4 py-3 text-gray-600">{p.room_name}</td>
                  <td className="px-4 py-3">
                    <Badge status={p.status} noCapacity={p.status === 'free' && availableSlots === 0} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.switch_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{p.switch_port_number ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p.cable_label || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end items-center">
                      {p.status === 'free' && (
                        <button onClick={() => setModal({ type: 'connect', port: p })}
                          className="text-green-600 hover:text-green-800 text-xs">Conectar</button>
                      )}
                      {p.status === 'connected' && (
                        <button onClick={() => handleDisconnect(p)}
                          className="text-orange-600 hover:text-orange-800 text-xs">Desconectar</button>
                      )}
                      <button onClick={() => setModal({ type: 'edit', port: p })}
                        className="text-blue-600 hover:text-blue-800 text-xs">Editar</button>
                      <button onClick={() => setDeleteDialog({ open: true, port: p })}
                        className="text-red-600 hover:text-red-800 text-xs">Excluir</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 bg-gray-50 border-t text-xs text-gray-500">
            {ports.length} porta{ports.length !== 1 ? 's' : ''} · Slots de switch disponíveis: {availableSlots}
          </div>
        </div>
      )}

      <Modal isOpen={modal.type === 'edit' || modal.type === 'add'} onClose={() => setModal({ type: null })}
        title={modal.type === 'edit' ? 'Editar Porta' : 'Nova Porta de Rede'}>
        <PortForm port={modal.port} rooms={rooms} onClose={() => setModal({ type: null })}
          onSave={() => { setModal({ type: null }); load() }} />
      </Modal>

      <Modal isOpen={modal.type === 'connect'} onClose={() => setModal({ type: null })}
        title="Conectar Porta ao Switch">
        {modal.port && (
          <ConnectForm port={modal.port} onClose={() => setModal({ type: null })}
            onSave={() => { setModal({ type: null }); load() }} />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir Porta"
        message={`Deseja excluir a porta "${deleteDialog.port?.label}"? A conexão também será removida.`}
      />
    </div>
  )
}
