import api from './axios'
import { Switch, SwitchPort } from '../types'

export const switchesApi = {
  list: () => api.get<{ data: Switch[] }>('/switches'),
  get: (id: number) => api.get<{ data: Switch }>(`/switches/${id}`),
  getPorts: (id: number) => api.get<{ data: SwitchPort[] }>(`/switches/${id}/ports`),
  create: (data: Partial<Switch>) => api.post<{ data: Switch }>('/switches', data),
  update: (id: number, data: Partial<Switch>) => api.put<{ data: Switch }>(`/switches/${id}`, data),
  delete: (id: number) => api.delete(`/switches/${id}`),
  updatePort: (id: number, data: Partial<SwitchPort>) =>
    api.put<{ data: SwitchPort }>(`/switch-ports/${id}`, data),
}
