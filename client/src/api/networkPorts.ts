import api from './axios'
import { NetworkPort } from '../types'

interface ListResponse {
  data: NetworkPort[]
  meta: { available_switch_slots: number }
}

export const networkPortsApi = {
  list: (params?: { room_id?: number; status?: string; search?: string; floor?: number }) =>
    api.get<ListResponse>('/network-ports', { params }),

  get: (id: number) => api.get<{ data: NetworkPort }>(`/network-ports/${id}`),

  create: (data: Partial<NetworkPort> & { room_id: number; label: string }) =>
    api.post<{ data: NetworkPort }>('/network-ports', data),

  update: (id: number, data: Partial<NetworkPort>) =>
    api.put<{ data: NetworkPort }>(`/network-ports/${id}`, data),

  updatePosition: (id: number, map_x: number, map_y: number) =>
    api.patch<{ data: { id: string; map_x: number; map_y: number } }>(`/network-ports/${id}/position`, { map_x, map_y }),

  delete: (id: number) => api.delete(`/network-ports/${id}`),
}
