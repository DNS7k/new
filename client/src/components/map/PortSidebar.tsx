import { useState } from 'react'
import { NetworkPort, Switch, SwitchPort } from '../../types'
import { Badge } from '../ui/Badge'
import { networkPortsApi } from '../../api/networkPorts'
import { connectionsApi } from '../../api/connections'
import { switchesApi } from '../../api/switches'
import { useToast } from '../ui/Toast'

interface PortSidebarProps {
  port: NetworkPort
  availableSlots: number
  onClose: () => void
  onRefresh: () => void
}

function ConnectPanel({ port, onDone }: { port: NetworkPort; onDone: () => void }) {
  const [switches, setSwitches] = useState<Switch[]>([])
  const [switchPorts, setSwitchPorts] = useState<SwitchPort[]>([])
  const [form, setForm] = useState({ switch_id: '', switch_port_id: '', cable_label: '' })
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const { toast } = useToast()

  const loadSwitches = () => {
    if (loaded) return
    switchesApi.list().then((r) => { setSwitches(r.data.data); setLoaded(true) })
  }

  const handleSwitchChange = (switchId: string) => {
    setForm((f) => ({ ...f, switch_id: switchId, switch_port_id: '' }))
    if (!switchId) { setSwitchPorts([]); return }
    switchesApi.getPorts(parseInt(switchId))
      .then((r) => setSwitchPorts(r.data.data.filter((p) => p.status === 'available')))
  }

  const handleConnect = async () => {
    if (!form.switch_port_id) return
    setLoading(true)
    try {
      await connectionsApi.create({
        network_port_id: port.id,
        switch_port_id: parseInt(form.switch_port_id),
        cable_label: form.cable_label || undefined,
      })
      toast('Porta conectada!', 'success')
      onDone()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast(msg || 'Erro ao conectar', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-4 p-3 bg-gray-50 rounded-lg space-y-3">
      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Conectar ao Switch</p>
      <select
        className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={form.switch_id}
        onChange={(e) => handleSwitchChange(e.target.value)}
        onFocus={loadSwitches}
      >
        <option value="">— Selecione o switch —</option>
        {switches.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.available_ports ?? 0} livres)</option>)}
      </select>
      {form.switch_id && (
        <select
          className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.switch_port_id}
          onChange={(e) => setForm((f) => ({ ...f, switch_port_id: e.target.value }))}
        >
          <option value="">— Porta do switch —</option>
          {switchPorts.map((p) => <option key={p.id} value={p.id}>Porta {p.port_number}</option>)}
        </select>
      )}
      <input
        className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Etiqueta do cabo (ex: CAB-001)"
        value={form.cable_label}
        onChange={(e) => setForm((f) => ({ ...f, cable_label: e.target.value }))}
      />
      <button
        onClick={handleConnect}
        disabled={loading || !form.switch_port_id}
        className="w-full bg-green-600 hover:bg-green-700 text-white text-sm py-1.5 rounded disabled:opacity-50"
      >
        {loading ? 'Conectando...' : 'Conectar'}
      </button>
    </div>
  )
}

export function PortSidebar({ port, availableSlots, onClose, onRefresh }: PortSidebarProps) {
  const [showConnect, setShowConnect] = useState(false)
  const [editStatus, setEditStatus] = useState(false)
  const [newStatus, setNewStatus] = useState(port.status)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleDisconnect = async () => {
    if (!port.connection_id) return
    setLoading(true)
    try {
      await connectionsApi.delete(port.connection_id)
      toast('Porta desconectada', 'success')
      onRefresh()
    } catch {
      toast('Erro ao desconectar', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async () => {
    setLoading(true)
    try {
      await networkPortsApi.update(port.id, { ...port, status: newStatus as NetworkPort['status'] })
      toast('Status atualizado', 'success')
      setEditStatus(false)
      onRefresh()
    } catch {
      toast('Erro ao atualizar', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-72 bg-white border-l shadow-sm flex flex-col h-full overflow-y-auto">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold text-gray-900 text-sm">Detalhes da Porta</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
      </div>

      <div className="p-4 space-y-3 flex-1">
        <div>
          <div className="text-xl font-bold text-gray-900">{port.label}</div>
          <div className="text-sm text-gray-500 mt-0.5">{port.room_name} · {port.floor}º andar</div>
        </div>

        <div className="flex items-center gap-2">
          <Badge status={port.status} noCapacity={port.status === 'free' && availableSlots === 0} />
          {port.status !== 'connected' && (
            <button onClick={() => setEditStatus(!editStatus)} className="text-xs text-blue-600 hover:text-blue-800">
              Alterar
            </button>
          )}
        </div>

        {editStatus && port.status !== 'connected' && (
          <div className="flex gap-2 items-center">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as NetworkPort['status'])}
              className="flex-1 border rounded px-2 py-1 text-sm"
            >
              <option value="free">Livre</option>
              <option value="reserved">Reservada</option>
              <option value="disabled">Desabilitada</option>
            </select>
            <button onClick={handleStatusChange} disabled={loading}
              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50">
              OK
            </button>
          </div>
        )}

        {port.description && (
          <p className="text-xs text-gray-500 bg-gray-50 rounded p-2">{port.description}</p>
        )}

        {port.status === 'connected' && (
          <div className="bg-green-50 rounded-lg p-3 space-y-1 text-sm">
            <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">Conexão Ativa</p>
            <p><span className="text-gray-500">Switch:</span> {port.switch_name}</p>
            <p><span className="text-gray-500">Porta:</span> {port.switch_port_number}</p>
            {port.cable_label && <p><span className="text-gray-500">Cabo:</span> {port.cable_label}</p>}
            <button
              onClick={handleDisconnect}
              disabled={loading}
              className="mt-2 w-full bg-orange-600 hover:bg-orange-700 text-white text-sm py-1.5 rounded disabled:opacity-50"
            >
              {loading ? 'Aguarde...' : 'Desconectar'}
            </button>
          </div>
        )}

        {port.status === 'free' && !showConnect && (
          <button
            onClick={() => setShowConnect(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm py-2 rounded-lg"
          >
            Conectar ao Switch
          </button>
        )}

        {port.status === 'free' && showConnect && (
          <ConnectPanel port={port} onDone={() => { setShowConnect(false); onRefresh() }} />
        )}
      </div>
    </div>
  )
}
