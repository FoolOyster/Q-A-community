import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { http } from '../lib/http'
import type { AuthResponse, AuthUser } from '../types/auth'
import { clearAuthToken, getAuthToken, setAuthToken } from '../utils/auth'
import { AuthContext, type AuthContextValue } from './AuthContext'

interface LoginResponseData {
  token: string
  user: AuthUser
}

interface ProfileResponseData extends AuthUser {
  stats: NonNullable<AuthUser['stats']>
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'data' in error.response &&
    typeof error.response.data === 'object' &&
    error.response.data !== null &&
    'message' in error.response.data &&
    typeof error.response.data.message === 'string'
  ) {
    return error.response.data.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return '请求失败，请稍后重试'
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  const logout = useCallback(() => {
    clearAuthToken()
    setUser(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    const response = await http.get<AuthResponse<ProfileResponseData>>('/me/profile')
    setUser(response.data.data)
  }, [])

  const login = useCallback(
    async (payload: { username: string; password: string }) => {
      try {
        const response = await http.post<AuthResponse<LoginResponseData>>('/auth/login', payload)
        setAuthToken(response.data.data.token)

        try {
          await refreshProfile()
        } catch {
          setUser(response.data.data.user)
        }
      } catch (error) {
        throw new Error(getErrorMessage(error))
      }
    },
    [refreshProfile],
  )

  const register = useCallback(
    async (payload: { username: string; email: string; password: string }) => {
      try {
        await http.post('/auth/register', payload)
        await login({
          username: payload.username,
          password: payload.password,
        })
      } catch (error) {
        throw new Error(getErrorMessage(error))
      }
    },
    [login],
  )

  useEffect(() => {
    async function initializeAuth() {
      const token = getAuthToken()

      if (!token) {
        setIsInitializing(false)
        return
      }

      try {
        await refreshProfile()
      } catch {
        logout()
      } finally {
        setIsInitializing(false)
      }
    }

    void initializeAuth()
  }, [logout, refreshProfile])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [isInitializing, login, logout, refreshProfile, register, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
