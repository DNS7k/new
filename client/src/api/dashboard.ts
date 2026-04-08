import api from './axios'
import { DashboardStats } from '../types'

export const dashboardApi = {
  stats: () => api.get<{ data: DashboardStats }>('/dashboard/stats'),
}
