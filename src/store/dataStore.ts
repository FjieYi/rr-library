import { create } from 'zustand'
import type { ReadRecord } from '../types'
import { fetchRecords, createRecord, updateRecord, deleteRecord } from '../api/readHistory'
import type { RecordInput } from '../api/readHistory'

interface AppState {
  isLoggedIn: boolean
  username: string
  login: (username: string) => void
  logout: () => void

  readHistories: ReadRecord[]
  wishList: ReadRecord[]
  loading: boolean
  error: string | null
  clearError: () => void

  fetchReadHistories: () => Promise<void>
  fetchWishList: () => Promise<void>
  addReadHistory: (input: RecordInput) => Promise<void>
  updateReadHistory: (id: number, input: RecordInput) => Promise<void>
  removeReadHistory: (id: number) => Promise<void>
  addWish: (input: RecordInput) => Promise<void>
  updateWish: (id: number, input: RecordInput) => Promise<void>
  removeWish: (id: number) => Promise<void>
}

const errorOf = (fallback: string) => (e: unknown) =>
  e instanceof Error ? e.message : fallback

export const useStore = create<AppState>((set) => ({
  isLoggedIn: false,
  username: '',
  login: (username) => set({ isLoggedIn: true, username }),
  logout: () => set({ isLoggedIn: false, username: '', readHistories: [], wishList: [], error: null }),

  readHistories: [],
  wishList: [],
  loading: false,
  error: null,
  clearError: () => set({ error: null }),

  fetchReadHistories: async () => {
    set({ loading: true, error: null })
    try {
      const records = await fetchRecords(true)
      set({ readHistories: records, loading: false })
    } catch (e) {
      set({ loading: false, error: errorOf('加载阅读历史失败')(e) })
    }
  },

  fetchWishList: async () => {
    set({ loading: true, error: null })
    try {
      const records = await fetchRecords(false)
      set({ wishList: records, loading: false })
    } catch (e) {
      set({ loading: false, error: errorOf('加载意愿清单失败')(e) })
    }
  },

  addReadHistory: async (input) => {
    set({ error: null })
    try {
      const created = await createRecord({ ...input, isBorrow: true })
      set((state) => ({ readHistories: [...state.readHistories, created] }))
    } catch (e) {
      set({ error: errorOf('新增失败')(e) })
      throw e
    }
  },

  updateReadHistory: async (id, input) => {
    set({ error: null })
    try {
      const updated = await updateRecord(id, input)
      set((state) => ({
        readHistories: state.readHistories.map((r) => (r.id === id ? updated : r)),
      }))
    } catch (e) {
      set({ error: errorOf('更新失败')(e) })
      throw e
    }
  },

  removeReadHistory: async (id) => {
    set({ error: null })
    try {
      await deleteRecord(id)
      set((state) => ({
        readHistories: state.readHistories.filter((r) => r.id !== id),
      }))
    } catch (e) {
      set({ error: errorOf('删除失败')(e) })
      throw e
    }
  },

  addWish: async (input) => {
    set({ error: null })
    try {
      const created = await createRecord({ ...input, isBorrow: false })
      set((state) => ({ wishList: [...state.wishList, created] }))
    } catch (e) {
      set({ error: errorOf('新增失败')(e) })
      throw e
    }
  },

  updateWish: async (id, input) => {
    set({ error: null })
    try {
      const updated = await updateRecord(id, input)
      set((state) => ({
        wishList: state.wishList.map((r) => (r.id === id ? updated : r)),
      }))
    } catch (e) {
      set({ error: errorOf('更新失败')(e) })
      throw e
    }
  },

  removeWish: async (id) => {
    set({ error: null })
    try {
      await deleteRecord(id)
      set((state) => ({
        wishList: state.wishList.filter((r) => r.id !== id),
      }))
    } catch (e) {
      set({ error: errorOf('删除失败')(e) })
      throw e
    }
  },
}))
