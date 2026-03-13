import axios from 'axios'
import { getAuthToken } from '../utils/auth'

export const http = axios.create({
  baseURL: 'http://localhost:3000/api',
  timeout: 10000,
})

http.interceptors.request.use((config) => {
  const token = getAuthToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})
