interface BadgeProps {
  status: 'connected' | 'free' | 'reserved' | 'disabled' | 'in_use' | 'available' | string
  noCapacity?: boolean
}

const statusConfig: Record<string, { label: string; className: string }> = {
  connected: { label: 'Conectada', className: 'bg-green-100 text-green-800' },
  free: { label: 'Livre', className: 'bg-blue-100 text-blue-800' },
  free_no_capacity: { label: 'Sem Switch', className: 'bg-red-100 text-red-800' },
  reserved: { label: 'Reservada', className: 'bg-yellow-100 text-yellow-800' },
  disabled: { label: 'Desabilitada', className: 'bg-gray-100 text-gray-600' },
  in_use: { label: 'Em Uso', className: 'bg-green-100 text-green-800' },
  available: { label: 'Disponível', className: 'bg-blue-100 text-blue-800' },
}

export function Badge({ status, noCapacity }: BadgeProps) {
  const key = status === 'free' && noCapacity ? 'free_no_capacity' : status
  const cfg = statusConfig[key] ?? { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}>
      {cfg.label}
    </span>
  )
}
