export interface Room {
  id: number
  name: string
  description: string | null
  floor: number
  color: string
  map_x: number
  map_y: number
  map_width: number
  map_height: number
  port_count?: number
  created_at: string
  updated_at: string
}

export interface NetworkPort {
  id: number
  label: string
  description: string | null
  status: 'connected' | 'free' | 'reserved' | 'disabled'
  map_x: number
  map_y: number
  room_id: number
  room_name: string
  floor: number
  connection_id: number | null
  cable_label: string | null
  connection_notes: string | null
  switch_port_id: number | null
  switch_port_number: number | null
  switch_port_label: string | null
  switch_id: number | null
  switch_name: string | null
  switch_ip: string | null
  created_at: string
  updated_at: string
}

export interface Rack {
  id: number
  name: string
  location: string | null
  description: string | null
  switch_count?: number
  created_at: string
  updated_at: string
}

export interface Switch {
  id: number
  rack_id: number | null
  name: string
  ip_address: string | null
  total_ports: number
  description: string | null
  rack_name?: string | null
  available_ports?: number
  used_ports?: number
  disabled_ports?: number
  created_at: string
  updated_at: string
}

export interface SwitchPort {
  id: number
  switch_id: number
  port_number: number
  label: string | null
  status: 'in_use' | 'available' | 'disabled'
  connection_id?: number | null
  cable_label?: string | null
  network_port_id?: number | null
  port_label?: string | null
  created_at: string
  updated_at: string
}

export interface Connection {
  id: number
  network_port_id: number
  switch_port_id: number
  cable_label: string | null
  notes: string | null
  network_port_label?: string
  room_name?: string
  switch_port_number?: number
  switch_name?: string
  switch_id?: number
  connected_at: string
  updated_at: string
}

export interface DashboardStats {
  total_ports: number
  connected: number
  free: number
  reserved: number
  disabled: number
  total_switches: number
  total_switch_slots: number
  used_switch_slots: number
  available_switch_slots: number
}
