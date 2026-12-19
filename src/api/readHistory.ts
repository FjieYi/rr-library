import type { ReadRecord } from '../types'

export interface RecordInput {
  bookName: string
  author?: string
  borrowTime?: string
  bookComment?: string
  note?: string
}

// 会话 token 存于 localStorage；服务端校验 Bearer token（见 server/auth.js）
const TOKEN_KEY = 'rr-token'
const USERNAME_KEY = 'rr-username'

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY)
export const getSavedUsername = () => localStorage.getItem(USERNAME_KEY)
export const saveAuth = (token: string, username: string) => {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USERNAME_KEY, username)
}
export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USERNAME_KEY)
}

// 会话失效（401）时通知 store 自动登出
export const UNAUTHORIZED_EVENT = 'rr-unauthorized'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  })
  if (res.status === 401) {
    clearAuth()
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
  }
  if (!res.ok) {
    let message = `请求失败 (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
    } catch {
      // 响应体不是 JSON 时忽略
    }
    throw new Error(message)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const fetchRecords = (isBorrow: boolean) =>
  request<ReadRecord[]>(`/api/read-history?isBorrow=${isBorrow}`)

export const createRecord = (input: RecordInput & { isBorrow: boolean }) =>
  request<ReadRecord>('/api/read-history', {
    method: 'POST',
    body: JSON.stringify(input),
  })

export const updateRecord = (id: number, input: RecordInput) =>
  request<ReadRecord>(`/api/read-history/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })

export const deleteRecord = (id: number) =>
  request<void>(`/api/read-history/${id}`, { method: 'DELETE' })

export const loginRequest = (username: string, password: string) =>
  request<{ token: string; username: string }>('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })

export const logoutRequest = () =>
  request<void>('/api/logout', { method: 'POST' })
