import type { ReadRecord } from '../types'

export interface RecordInput {
  bookName: string
  author?: string
  borrowTime?: string
  bookComment?: string
  note?: string
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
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
