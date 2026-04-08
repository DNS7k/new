import { useEffect, useState } from 'react'
import { switchesApi } from '../api/switches'
import { racksApi } from '../api/racks'
import { Switch, SwitchPort, Rack } from '../types'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { PageSpinner } from '../components/ui/Spinner'

function SwitchPortGrid({ switchId }: { switchId: number }) {
  const [ports, setPorts] = useState<SwitchPort[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    switchesApi.getPorts(switchId).then((r) => setPorts(r.data.data)).finally(() => setLoading(false))
  }, [switchId])

  if (loading) return <div className="p-4 text-center text-sm text-gray-500">Carregando portas...</div>

  const portColor = (s: SwitchPort) => {
    if (s.status === 'in_use') return 'bg-green-500 text-white'
    if (s.status === 'disabled') return 'bg-gray-200 text-gray-400'
    return 'bg-blue-100 text-blue-700'
  }

  return (
    <div className="p-4">
      <div className="flex gap-2 text-xs mb-3">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500 inline-block"/> Em Uso</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-100 inline-block"/> Disponível</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-200 inline-block"/> Desabilitada</span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(48px, 1fr))' }}>
        {ports.map((p) => (
          <div
            key={p.id}
            title={p.status === 'in_use' ? `Conectado: ${p.port_label || 'Porta ' + p.port_number}` : `Porta ${p.port_number} - ${p.status}`}
            className={`rounded text-xs font-mono text-center py-1 px-0.5 cursor-default select-none ${portColor(p)}`}
          >
            {p.port_number}
          </div>
        ))}
      </div>
    </div>
  )
}

function SwitchForm({ sw, racks, onSave, onClose }: { sw?: Switch; racks: Rack[]; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState({
    name: sw?.name || '',
    rack_id: sw?.rack_id?.toString() || '',
    ip_address: sw?.ip_address || '',
    total_ports: sw?.total_ports?.toString() || '24',
    description: sw?.description || '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Nome é obrigatório'); return }
    const totalPorts = parseInt(form.total_ports)
    if (isNaN(totalPorts) || totalPorts < 1 || totalPorts > 512) { setError('Total de portas: 1-512'); return }
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        rack_id: form.rack_id ? parseInt(form.rack_id) : null,
        ip_address: form.ip_address || null,
        total_ports: totalPorts,
        description: form.description || null,
      }
      if (sw) {
        await switchesApi.update(sw.id, payload)
        toast('Switch atualizado', 'success')
      } else {
        await switchesApi.create(payload)
        toast('Switch criado', 'success')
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
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Ex: SW-CORE-01" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Rack</label>
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.rack_id} onChange={(e) => set('rack_id', e.target.value)}>
            <option value="">— Sem rack —</option>
            {racks.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Total de Portas *</label>
          <input type="number" min={1} max={512}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.total_ports} onChange={(e) => set('total_ports', e.target.value)} />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Endereço IP</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.ip_address} onChange={(e) => set('ip_address', e.target.value)} placeholder="Ex: 192.168.1.1" />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
          <textarea className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} />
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

export function SwitchesPage() {
  const [switches, setSwitches] = useState<Switch[]>([])
  const [racks, setRacks] = useState<Rack[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [modal, setModal] = useState<{ open: boolean; sw?: Switch }>({ open: false })
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; sw?: Switch }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const load = () => {
    setLoading(true)
    Promise.all([switchesApi.list(), racksApi.list()])
      .then(([sw, r]) => { setSwitches(sw.data.data); setRacks(r.data.data) })
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async () => {
    if (!deleteDialog.sw) return
    setDeleting(true)
    try {
      await switchesApi.delete(deleteDialog.sw.id)
      toast('Switch excluído', 'success')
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
        <h1 className="text-2xl font-bold text-gray-900">Switches</h1>
        <button onClick={() => setModal({ open: true })}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
          + Novo Switch
        </button>
      </div>

      {switches.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🖧</div>
          <p>Nenhum switch cadastrado</p>
        </div>
      ) : (
        <div className="space-y-3">
          {switches.map((sw) => {
            const used = sw.used_ports ?? 0
            const total = sw.total_ports
            const pct = total > 0 ? Math.round((used / total) * 100) : 0
            const available = sw.available_ports ?? 0

            return (
              <div key={sw.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-900">{sw.name}</span>
                      {sw.rack_name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{sw.rack_name}</span>}
                      {sw.ip_address && <span className="text-xs text-gray-400">{sw.ip_address}</span>}
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1 bg-gray-100 rounded-full h-2 max-w-xs">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-gray-500">{used}/{total} portas usadas · {available} disponíveis</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setExpandedId(expandedId === sw.id ? null : sw.id)}
                      className="text-sm text-blue-600 hover:text-blue-800 px-3 py-1 border border-blue-200 rounded-lg"
                    >
                      {expandedId === sw.id ? 'Ocultar' : 'Ver Portas'}
                    </button>
                    <button onClick={() => setModal({ open: true, sw })}
                      className="text-blue-600 hover:text-blue-800 text-xs">Editar</button>
                    <button onClick={() => setDeleteDialog({ open: true, sw })}
                      className="text-red-600 hover:text-red-800 text-xs">Excluir</button>
                  </div>
                </div>
                {expandedId === sw.id && <div className="border-t"><SwitchPortGrid switchId={sw.id} /></div>}
              </div>
            )
          })}
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })}
        title={modal.sw ? 'Editar Switch' : 'Novo Switch'} size="md">
        <SwitchForm sw={modal.sw} racks={racks} onClose={() => setModal({ open: false })}
          onSave={() => { setModal({ open: false }); load() }} />
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir Switch"
        message={`Deseja excluir o switch "${deleteDialog.sw?.name}"? Todas as portas e conexões serão removidas.`}
      />
    </div>
  )
}
