import { useEffect, useState } from 'react'
import { connectionsApi } from '../api/connections'
import { networkPortsApi } from '../api/networkPorts'
import { switchesApi } from '../api/switches'
import { Connection, NetworkPort, Switch, SwitchPort } from '../types'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

function ConnectionForm({ onSave, onClose }: { onSave: () => void; onClose: () => void }) {
  const [freePorts, setFreePorts] = useState<NetworkPort[]>([])
  const [switches, setSwitches] = useState<Switch[]>([])
  const [switchPorts, setSwitchPorts] = useState<SwitchPort[]>([])
  const [form, setForm] = useState({ network_port_id: '', switch_id: '', switch_port_id: '', cable_label: '', notes: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    Promise.all([networkPortsApi.list({ status: 'free' }), switchesApi.list()])
      .then(([p, s]) => { setFreePorts(p.data.data); setSwitches(s.data.data) })
  }, [])

  useEffect(() => {
    if (!form.switch_id) { setSwitchPorts([]); return }
    switchesApi.getPorts(parseInt(form.switch_id))
      .then((r) => setSwitchPorts(r.data.data.filter((p) => p.status === 'available')))
  }, [form.switch_id])

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.network_port_id || !form.switch_port_id) { setError('Selecione a porta de rede e a porta do switch'); return }
    setLoading(true)
    try {
      await connectionsApi.create({
        network_port_id: parseInt(form.network_port_id),
        switch_port_id: parseInt(form.switch_port_id),
        cable_label: form.cable_label || undefined,
        notes: form.notes || undefined,
      })
      toast('Conexão criada', 'success')
      onSave()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Erro ao criar conexão')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Porta de Rede (livre) *</label>
        <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.network_port_id} onChange={(e) => set('network_port_id', e.target.value)}>
          <option value="">— Selecione a porta —</option>
          {freePorts.map((p) => (
            <option key={p.id} value={p.id}>{p.label} ({p.room_name})</option>
          ))}
        </select>
        {freePorts.length === 0 && <p className="text-xs text-gray-500 mt-1">Nenhuma porta livre disponível</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Switch *</label>
        <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.switch_id} onChange={(e) => { set('switch_id', e.target.value); set('switch_port_id', '') }}>
          <option value="">— Selecione o switch —</option>
          {switches.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.available_ports ?? 0} disponíveis)</option>
          ))}
        </select>
      </div>
      {form.switch_id && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Porta do Switch *</label>
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.switch_port_id} onChange={(e) => set('switch_port_id', e.target.value)}>
            <option value="">— Selecione a porta —</option>
            {switchPorts.map((p) => (
              <option key={p.id} value={p.id}>Porta {p.port_number}{p.label ? ` (${p.label})` : ''}</option>
            ))}
          </select>
          {switchPorts.length === 0 && <p className="text-xs text-orange-600 mt-1">Nenhuma porta disponível neste switch</p>}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Etiqueta do Cabo</label>
        <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.cable_label} onChange={(e) => set('cable_label', e.target.value)} placeholder="Ex: CAB-001" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
        <textarea className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancelar</button>
        <button onClick={handleSubmit} disabled={loading}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Salvando...' : 'Criar Conexão'}
        </button>
      </div>
    </div>
  )
}

export function ConnectionsPage() {
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; conn?: Connection }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const load = () => {
    setLoading(true)
    connectionsApi.list().then((r) => setConnections(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async () => {
    if (!deleteDialog.conn) return
    setDeleting(true)
    try {
      await connectionsApi.delete(deleteDialog.conn.id)
      toast('Conexão removida', 'success')
      setDeleteDialog({ open: false })
      load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast(msg || 'Erro ao remover', 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <PageSpinner />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Conexões</h1>
        <button onClick={() => setModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
          + Nova Conexão
        </button>
      </div>

      {connections.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🔗</div>
          <p>Nenhuma conexão cadastrada</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Porta de Rede</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Sala</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Switch</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Porta Switch</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Cabo</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Conectado em</th>
                <th className="w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {connections.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.network_port_label}</td>
                  <td className="px-4 py-3 text-gray-600">{c.room_name}</td>
                  <td className="px-4 py-3 text-gray-600">{c.switch_name}</td>
                  <td className="px-4 py-3 text-gray-600">{c.switch_port_number}</td>
                  <td className="px-4 py-3 text-gray-500">{c.cable_label || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(c.connected_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setDeleteDialog({ open: true, conn: c })}
                      className="text-red-600 hover:text-red-800 text-xs">Remover</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modal} onClose={() => setModal(false)} title="Nova Conexão" size="md">
        <ConnectionForm onClose={() => setModal(false)} onSave={() => { setModal(false); load() }} />
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remover Conexão"
        message={`Deseja remover a conexão de "${deleteDialog.conn?.network_port_label}"? A porta voltará para o status "Livre".`}
      />
    </div>
  )
}
