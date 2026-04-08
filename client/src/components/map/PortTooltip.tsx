import { NetworkPort } from '../../types'
import { getPortColor } from './PortMarker'

interface PortTooltipProps {
  port: NetworkPort
  x: number
  y: number
  availableSlots: number
}

const STATUS_LABELS: Record<string, string> = {
  connected: 'Conectada',
  free: 'Livre',
  reserved: 'Reservada',
  disabled: 'Desabilitada',
}

export function PortTooltip({ port, x, y, availableSlots }: PortTooltipProps) {
  const color = getPortColor(port, availableSlots)

  return (
    <div
      className="fixed z-50 pointer-events-none bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm w-52"
      style={{ left: x + 12, top: y - 10 }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <span className="font-semibold text-gray-900">{port.label}</span>
      </div>
      <div className="space-y-1 text-xs text-gray-600">
        <div><span className="text-gray-400">Sala:</span> {port.room_name}</div>
        <div>
          <span className="text-gray-400">Status:</span>{' '}
          <span style={{ color }}>{STATUS_LABELS[port.status] ?? port.status}</span>
          {port.status === 'free' && availableSlots === 0 && (
            <span className="ml-1 text-red-500">(sem switch)</span>
          )}
        </div>
        {port.status === 'connected' && (
          <>
            <div><span className="text-gray-400">Switch:</span> {port.switch_name}</div>
            <div><span className="text-gray-400">Porta SW:</span> {port.switch_port_number}</div>
            {port.cable_label && <div><span className="text-gray-400">Cabo:</span> {port.cable_label}</div>}
          </>
        )}
        {port.description && (
          <div className="mt-1 text-gray-400 italic truncate">{port.description}</div>
        )}
      </div>
    </div>
  )
}
