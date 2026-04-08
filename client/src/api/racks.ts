import api from './axios'
import { Rack } from '../types'

export const racksApi = {
  list: () => api.get<{ data: Rack[] }>('/racks'),
  get: (id: number) => api.get<{ data: Rack }>(`/racks/${id}`),
  create: (data: Partial<Rack>) => api.post<{ data: Rack }>('/racks', data),
  update: (id: number, data: Partial<Rack>) => api.put<{ data: Rack }>(`/racks/${id}`, data),
  delete: (id: number) => api.delete(`/racks/${id}`),
}
