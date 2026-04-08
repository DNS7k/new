import { useEffect, useState } from 'react'
import { racksApi } from '../api/racks'
import { Rack } from '../types'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

function RackForm({ rack, onSave, onClose }: { rack?: Rack; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: rack?.name || '', location: rack?.location || '', description: rack?.description || '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Nome é obrigatório'); return }
    setLoading(true)
    try {
      if (rack) {
        await racksApi.update(rack.id, form)
        toast('Rack atualizado', 'success')
      } else {
        await racksApi.create(form)
        toast('Rack criado', 'success')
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
        <label className="block text-sm font-medium text-gray-700 mb-1">Localização</label>
        <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Ex: Sala do servidor" />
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

export function RacksPage() {
  const [racks, setRacks] = useState<Rack[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<{ open: boolean; rack?: Rack }>({ open: false })
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; rack?: Rack }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const load = () => {
    setLoading(true)
    racksApi.list().then((r) => setRacks(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async () => {
    if (!deleteDialog.rack) return
    setDeleting(true)
    try {
      await racksApi.delete(deleteDialog.rack.id)
      toast('Rack excluído', 'success')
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
        <h1 className="text-2xl font-bold text-gray-900">Racks</h1>
        <button onClick={() => setModal({ open: true })}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
          + Novo Rack
        </button>
      </div>

      {racks.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🗄️</div>
          <p>Nenhum rack cadastrado</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Nome</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Localização</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Switches</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Descrição</th>
                <th className="w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {racks.map((rack) => (
                <tr key={rack.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{rack.name}</td>
                  <td className="px-4 py-3 text-gray-600">{rack.location || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{rack.switch_count ?? 0}</td>
                  <td className="px-4 py-3 text-gray-500 truncate max-w-xs">{rack.description || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setModal({ open: true, rack })}
                        className="text-blue-600 hover:text-blue-800 text-xs">Editar</button>
                      <button onClick={() => setDeleteDialog({ open: true, rack })}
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
        title={modal.rack ? 'Editar Rack' : 'Novo Rack'}>
        <RackForm rack={modal.rack} onClose={() => setModal({ open: false })}
          onSave={() => { setModal({ open: false }); load() }} />
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir Rack"
        message={`Deseja excluir o rack "${deleteDialog.rack?.name}"? Apenas racks sem switches podem ser excluídos.`}
      />
    </div>
  )
}
