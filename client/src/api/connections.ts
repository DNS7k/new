import api from './axios'
import { Connection } from '../types'

export const connectionsApi = {
  list: () => api.get<{ data: Connection[] }>('/connections'),
  get: (id: number) => api.get<{ data: Connection }>(`/connections/${id}`),
  create: (data: { network_port_id: number; switch_port_id: number; cable_label?: string; notes?: string }) =>
    api.post<{ data: Connection }>('/connections', data),
  update: (id: number, data: { cable_label?: string; notes?: string }) =>
    api.put<{ data: Connection }>(`/connections/${id}`, data),
  delete: (id: number) => api.delete(`/connections/${id}`),
}
