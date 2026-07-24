/**
 * Utilitários para requisições HTTP com funcionalidades específicas.
 * Baseado no cliente HTTP centralizado com interceptadores.
 *
 * Nota: retry automático (autoRetry) não deve ser habilitado em métodos
 * não-idempotentes (POST/PUT sem garantia de idempotência), para evitar
 * efeitos colaterais duplicados no servidor.
 */

import type { AxiosRequestConfig, AxiosResponse } from 'axios'

import apiClient from './client'
import type {
  ApiError,
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  RequestOptions,
} from './types'

const isDebugMode = import.meta.env.VITE_DEBUG_MODE === 'true'

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status
    return typeof status === 'number' ? status : undefined
  }
  return undefined
}

const withRetry = async function <T>(
  requestFn: () => Promise<AxiosResponse<T>>,
  maxRetries: number = 3,
): Promise<AxiosResponse<T>> {
  let lastError: unknown

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await requestFn()
    } catch (error: unknown) {
      lastError = error
      const status = getErrorStatus(error)

      // Não fazer retry para erros 4xx (exceto 408, 429)
      if (
        status !== undefined &&
        status >= 400 &&
        status < 500 &&
        status !== 408 &&
        status !== 429
      ) {
        throw error
      }

      if (attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000)

        await new Promise((resolve) => setTimeout(resolve, delay))

        if (isDebugMode) {
          console.log(`[API] Retry ${attempt}/${maxRetries} em ${delay}ms`)
        }
      }
    }
  }

  throw lastError
}

const makeRequest = async <T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  data?: unknown,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  const { autoRetry = false, maxRetries = 3, customHeaders, ...config } = options

  const requestConfig: AxiosRequestConfig = {
    method,
    url,
    data,
    headers: {
      ...config.headers,
      ...customHeaders,
    },
    ...config,
  }

  // FormData precisa do boundary definido pelo runtime — remove Content-Type JSON padrão.
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    requestConfig.headers = {
      ...requestConfig.headers,
      'Content-Type': false,
    }
  }

  const makeRequestFn = () => apiClient.request<T>(requestConfig)

  try {
    const response = autoRetry
      ? await withRetry(makeRequestFn, maxRetries)
      : await makeRequestFn()

    return {
      data: response.data,
      success: true,
      status: response.status,
      message: response.statusText,
    }
  } catch (error: unknown) {
    const apiError: ApiError =
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      'status' in error
        ? (error as ApiError)
        : error instanceof Error
          ? {
              message: error.message,
              status: 500,
            }
          : {
              message: 'Erro na requisição',
              status: 500,
              details: error,
            }

    throw apiError
  }
}

/** Requisição GET (retry habilitado por padrão — método idempotente). */
export const get = async <T = unknown>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>('GET', url, undefined, {
    autoRetry: true,
    maxRetries: 2,
    ...options,
  })
}

/** Requisição POST — não habilite autoRetry sem idempotência garantida. */
export const post = async <T = unknown>(
  url: string,
  data?: unknown,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>('POST', url, data, options)
}

/** Requisição PUT — não habilite autoRetry sem idempotência garantida. */
export const put = async <T = unknown>(
  url: string,
  data?: unknown,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>('PUT', url, data, options)
}

export const patch = async <T = unknown>(
  url: string,
  data?: unknown,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>('PATCH', url, data, options)
}

export const del = async <T = unknown>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>('DELETE', url, undefined, options)
}

export const upload = async <T = unknown>(
  url: string,
  file: File | FormData,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  const formData = file instanceof FormData ? file : new FormData()

  if (file instanceof File) {
    formData.append('file', file)
  }

  return makeRequest<T>('POST', url, formData, options)
}

export const download = async (
  url: string,
  filename?: string,
  options: RequestOptions = {},
): Promise<void> => {
  try {
    const response = await apiClient.get(url, {
      ...options,
      responseType: 'blob',
    })

    const blob = new Blob([response.data])
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = downloadUrl
    link.download = filename || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  } catch (error: unknown) {
    console.error('[API] Erro no download:', error)
    throw error
  }
}

export const withTimeout = async <T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  data?: unknown,
  timeoutMs: number = 5000,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  return makeRequest<T>(method, url, data, {
    ...options,
    timeout: timeoutMs,
  })
}

export const getPaginated = async <T = unknown>(
  url: string,
  params: PaginationParams = {},
  options: RequestOptions = {},
): Promise<ApiResponse<PaginatedResponse<T>>> => {
  const searchParams = new URLSearchParams()

  if (params.page) searchParams.append('page', params.page.toString())
  if (params.limit) searchParams.append('limit', params.limit.toString())
  if (params.sort) searchParams.append('sort', params.sort)
  if (params.order) searchParams.append('order', params.order)
  if (params.search) searchParams.append('search', params.search)

  if (params.filters) {
    Object.entries(params.filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(`filter[${key}]`, String(value))
      }
    })
  }

  const query = searchParams.toString()
  const fullUrl = query ? `${url}?${query}` : url

  return get<PaginatedResponse<T>>(fullUrl, {
    autoRetry: true,
    ...options,
  })
}

const cache = new Map<string, { data: unknown; timestamp: number; ttl: number }>()

export const getCached = async <T = unknown>(
  url: string,
  ttlMs: number = 300_000,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> => {
  const cacheKey = `${url}_${JSON.stringify(options)}`
  const cached = cache.get(cacheKey)

  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    if (isDebugMode) {
      console.log(`[API] Cache hit para ${url}`)
    }

    return {
      data: cached.data as T,
      success: true,
      status: 200,
      message: 'Cached response',
    }
  }

  try {
    const response = await get<T>(url, options)

    cache.set(cacheKey, {
      data: response.data,
      timestamp: Date.now(),
      ttl: ttlMs,
    })

    return response
  } catch (error: unknown) {
    if (cached) {
      console.warn('[API] Usando cache expirado devido a erro na requisição')

      return {
        data: cached.data as T,
        success: true,
        status: 200,
        message: 'Stale cached response',
      }
    }

    throw error
  }
}

/** Limpa o cache inteiro ou entradas cujo key casa com o padrão (regex string). */
export const clearCache = (urlPattern?: string): void => {
  if (urlPattern) {
    const regex = new RegExp(urlPattern)
    const keysToDelete: string[] = []

    cache.forEach((_, key) => {
      if (regex.test(key)) {
        keysToDelete.push(key)
      }
    })

    keysToDelete.forEach((key) => cache.delete(key))
  } else {
    cache.clear()
  }
}

export { apiClient }
