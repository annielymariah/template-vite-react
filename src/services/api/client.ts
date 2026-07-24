import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

import type { ApiError } from './types'

type TokenGetter = () => string | null | undefined

let authTokenGetter: TokenGetter | null = null

/**
 * Registra um getter de token sem acoplar o client ao React.
 * O AuthProvider (quando existir) deve chamar isso no mount.
 */

export function setAuthTokenGetter(getter: TokenGetter | null): void {
  authTokenGetter = getter
}

function resolveToken(): string | null {
  if (authTokenGetter) {
    return authTokenGetter() ?? null
  }

  try {
    return localStorage.getItem('auth_token')
  } catch {
    return null
  }
}

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; code?: string; details?: unknown }>
    const status = axiosError.response?.status ?? 500
    const data = axiosError.response?.data

    return {
      message:
        (typeof data === 'object' && data && 'message' in data && data.message) ||
        axiosError.message ||
        'Erro na requisição',
      status,
      code: typeof data === 'object' && data && 'code' in data ? data.code : axiosError.code,
      details: typeof data === 'object' && data && 'details' in data ? data.details : data,
    }
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      status: 500,
    }
  }

  return {
    message: 'Erro desconhecido',
    status: 500,
    details: error,
  }
}

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = resolveToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    return Promise.reject(apiError)
  },
)

export default apiClient
export { apiClient }
