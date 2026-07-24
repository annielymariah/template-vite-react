import type { AxiosRequestConfig } from 'axios'

export interface ApiResponse<T = unknown> {
  data: T
  success: boolean
  status: number
  message: string
}

export interface ApiError {
  message: string
  status: number
  code?: string
  details?: unknown
}

export interface RequestOptions extends Omit<AxiosRequestConfig, 'url' | 'method'> {
  /** Se deve mostrar indicador de loading (consumido pela UI, não pelo client) */
  showLoader?: boolean
  /** Se deve fazer retry automático em caso de erro */
  autoRetry?: boolean
  /** Número máximo de tentativas (default: 3) */
  maxRetries?: number
  /** Headers customizados adicionais */
  customHeaders?: Record<string, string>
}

export interface PaginationParams {
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
  search?: string
  filters?: Record<string, unknown>
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}
