import { useEffect, useState } from 'react'
import { roomsApi } from '../api/rooms'
import { Room } from '../types'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

const ROOM_COLORS = [
  '#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE',
  '#CFFAFE', '#FEE2E2', '#E5E7EB', '#D1D5DB',
]

function RoomForm({ room, onSave, onClose }: { room?: Room; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({
    name: room?.name || '',
    description: room?.description || '',
    floor: room?.floor || 1,
    color: room?.color || '#DBEAFE',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Nome é obrigatório'); return }
    setLoading(true)
    try {
      if (room) {
        await roomsApi.update(room.id, form)
        toast('Sala atualizada', 'success')
      } else {
        await roomsApi.create(form)
        toast('Sala criada', 'success')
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
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
        <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.name} onChange={(e) => set('name', e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Andar</label>
        <input type="number" min={1} max={99}
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.floor} onChange={(e) => set('floor', parseInt(e.target.value))} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Cor no Mapa</label>
        <div className="flex gap-2 flex-wrap">
          {ROOM_COLORS.map((c) => (
            <button key={c} onClick={() => set('color', c)}
              style={{ backgroundColor: c }}
              className={`w-8 h-8 rounded-full border-2 transition-transform ${form.color === c ? 'border-blue-600 scale-110' : 'border-transparent'}`}
            />
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
        <textarea className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} />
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

export function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<{ open: boolean; room?: Room }>({ open: false })
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; room?: Room }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const load = () => {
    setLoading(true)
    roomsApi.list().then((r) => setRooms(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async () => {
    if (!deleteDialog.room) return
    setDeleting(true)
    try {
      await roomsApi.delete(deleteDialog.room.id)
      toast('Sala excluída', 'success')
      setDeleteDialog({ open: false })
      load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast(msg || 'Erro ao excluir', 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <PageSpinner />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Salas</h1>
        <button onClick={() => setModal({ open: true })}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
          + Nova Sala
        </button>
      </div>

      {rooms.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🏢</div>
          <p>Nenhuma sala cadastrada</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Cor</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Nome</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Andar</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Portas</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Descrição</th>
                <th className="w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rooms.map((room) => (
                <tr key={room.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="w-6 h-6 rounded-full border border-gray-200" style={{ backgroundColor: room.color }} />
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{room.name}</td>
                  <td className="px-4 py-3 text-gray-600">{room.floor}º andar</td>
                  <td className="px-4 py-3 text-gray-600">{room.port_count ?? 0}</td>
                  <td className="px-4 py-3 text-gray-500 truncate max-w-xs">{room.description || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setModal({ open: true, room })}
                        className="text-blue-600 hover:text-blue-800 text-xs">Editar</button>
                      <button onClick={() => setDeleteDialog({ open: true, room })}
                        className="text-red-600 hover:text-red-800 text-xs">Excluir</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })}
        title={modal.room ? 'Editar Sala' : 'Nova Sala'}>
        <RoomForm room={modal.room} onClose={() => setModal({ open: false })}
          onSave={() => { setModal({ open: false }); load() }} />
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir Sala"
        message={`Deseja excluir a sala "${deleteDialog.room?.name}"? Apenas salas sem portas podem ser excluídas.`}
      />
    </div>
  )
}
