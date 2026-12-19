import { create } from 'zustand'
import type { ReadRecord } from '../types'
import {
  fetchRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  loginRequest,
  logoutRequest,
  saveAuth,
  clearAuth,
  getAuthToken,
  getSavedUsername,
  UNAUTHORIZED_EVENT,
} from '../api/readHistory'
import type { RecordInput } from '../api/readHistory'

interface AppState {
  isLoggedIn: boolean
  username: string
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>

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

const resetAuth = () => set({ isLoggedIn: false, username: '', readHistories: [], wishList: [], error: null })

// 刷新页面后从 localStorage 恢复会话（token 有效期由服务端校验，失效时自动登出）
const savedToken = getAuthToken()
const savedUsername = getSavedUsername()

export const useStore = create<AppState>((set) => ({
  isLoggedIn: Boolean(savedToken && savedUsername),
  username: savedUsername ?? '',
  login: async (username, password) => {
    // 服务端校验账号/密码（来自服务器上 pwds.properties 的 loginname/loginpw）；
    // 校验失败时抛出带原因的 Error，由登录页展示
    const { token, username: name } = await loginRequest(username, password)
    saveAuth(token, name)
    set({ isLoggedIn: true, username: name })
  },
  logout: async () => {
    try {
      await logoutRequest()
    } catch {
      // 服务端登出失败（如网络异常）也继续本地登出
    } finally {
      clearAuth()
      resetAuth()
    }
  },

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

// 服务端返回 401（会话过期/未登录）时自动登出并清空数据
window.addEventListener(UNAUTHORIZED_EVENT, () => {
  clearAuth()
  useStore.setState({ isLoggedIn: false, username: '', readHistories: [], wishList: [], error: null })
})
