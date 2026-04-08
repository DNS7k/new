import api from './axios'
import { Room, NetworkPort } from '../types'

export const roomsApi = {
  list: (floor?: number) =>
    api.get<{ data: Room[] }>('/rooms', { params: floor ? { floor } : {} }),

  get: (id: number) => api.get<{ data: Room }>(`/rooms/${id}`),

  getPorts: (id: number) => api.get<{ data: NetworkPort[] }>(`/rooms/${id}/ports`),

  create: (data: Partial<Room>) => api.post<{ data: Room }>('/rooms', data),

  update: (id: number, data: Partial<Room>) => api.put<{ data: Room }>(`/rooms/${id}`, data),

  delete: (id: number) => api.delete(`/rooms/${id}`),
}
