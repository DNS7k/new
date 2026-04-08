import { useEffect, useState } from 'react'
import { dashboardApi } from '../api/dashboard'
import { DashboardStats } from '../types'
import { PageSpinner } from '../components/ui/Spinner'

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`bg-white rounded-xl border-l-4 ${color} p-5 shadow-sm`}>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
  )
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.stats().then((r) => setStats(r.data.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <PageSpinner />

  if (!stats) return <p className="text-red-600">Erro ao carregar estatísticas</p>

  const portsSemSwitch = Math.max(0, stats.free - stats.available_switch_slots)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {portsSemSwitch > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 mb-6 flex items-start gap-3">
          <span className="text-xl">⚠️</span>
          <div>
            <strong>Atenção:</strong> {portsSemSwitch} porta{portsSemSwitch > 1 ? 's' : ''} livre{portsSemSwitch > 1 ? 's' : ''} sem slot de switch disponível.
            <span className="block text-sm mt-0.5 text-red-700">
              Há mais portas de parede livres do que portas disponíveis nos switches.
            </span>
          </div>
        </div>
      )}

      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Portas de Rede</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <StatCard label="Total"         value={stats.total_ports}  color="border-gray-400" />
        <StatCard label="Conectadas"    value={stats.connected}    color="border-green-500" />
        <StatCard label="Livres"        value={stats.free}         color="border-blue-500" />
        <StatCard label="Reservadas"    value={stats.reserved}     color="border-yellow-500" />
        <StatCard label="Desabilitadas" value={stats.disabled}     color="border-gray-300" />
      </div>

      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Infraestrutura de Switch</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total de Switches"      value={stats.total_switches}      color="border-indigo-500" />
        <StatCard label="Slots de Switch Total"  value={stats.total_switch_slots}  color="border-purple-500" />
        <StatCard label="Slots Disponíveis"      value={stats.available_switch_slots} color={stats.available_switch_slots === 0 ? 'border-red-500' : 'border-teal-500'} />
      </div>

      {stats.total_ports > 0 && (
        <>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Ocupação das Portas</h2>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-sm text-gray-600 w-28">Conectadas</div>
              <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                <div
                  className="bg-green-500 h-4 rounded-full transition-all"
                  style={{ width: `${(stats.connected / stats.total_ports) * 100}%` }}
                />
              </div>
              <div className="text-sm font-medium text-gray-700 w-12 text-right">
                {Math.round((stats.connected / stats.total_ports) * 100)}%
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm text-gray-600 w-28">Slots Switch</div>
              <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                <div
                  className="bg-indigo-500 h-4 rounded-full transition-all"
                  style={{ width: stats.total_switch_slots > 0 ? `${(stats.used_switch_slots / stats.total_switch_slots) * 100}%` : '0%' }}
                />
              </div>
              <div className="text-sm font-medium text-gray-700 w-12 text-right">
                {stats.total_switch_slots > 0
                  ? Math.round((stats.used_switch_slots / stats.total_switch_slots) * 100)
                  : 0}%
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
