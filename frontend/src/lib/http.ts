import axios from 'axios'
import { getAuthToken } from '../utils/auth'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000,
})

http.interceptors.request.use((config) => {
  const token = getAuthToken()
  config.headers = config.headers ?? {}

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})
