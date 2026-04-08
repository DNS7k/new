import api from './axios'

export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ data: { token: string; username: string } }>('/auth/login', { username, password }),

  me: () => api.get<{ data: { username: string } }>('/auth/me'),
}
