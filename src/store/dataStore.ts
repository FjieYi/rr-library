import { create } from 'zustand'
import type { BorrowRecord, WishItem } from '../types'

interface AppState {
  isLoggedIn: boolean
  username: string
  login: (username: string) => void
  logout: () => void

  borrowRecords: BorrowRecord[]
  addBorrow: (record: Omit<BorrowRecord, 'id'>) => void
  updateBorrow: (id: number, record: Omit<BorrowRecord, 'id'>) => void
  deleteBorrow: (id: number) => void

  wishList: WishItem[]
  addWish: (item: Omit<WishItem, 'id'>) => void
  updateWish: (id: number, item: Omit<WishItem, 'id'>) => void
  deleteWish: (id: number) => void
}

const initialBorrow: BorrowRecord[] = [
  { id: 1, title: '深入理解计算机系统', author: 'Randal E. Bryant', borrowDate: '2025-03-15', notes: '经典教材，值得反复阅读' },
  { id: 2, title: '设计模式', author: 'GoF', borrowDate: '2025-04-20', notes: '面向对象设计必读' },
  { id: 3, title: '重构：改善既有代码的设计', author: 'Martin Fowler', borrowDate: '2025-05-10', notes: '代码整洁之道' },
]

const initialWish: WishItem[] = [
  { id: 1, title: '算法导论', author: 'Thomas H. Cormen', notes: '算法学习经典' },
  { id: 2, title: '人月神话', author: 'Frederick P. Brooks', notes: '软件工程管理' },
]

let nextBorrowId = 4
let nextWishId = 3

export const useStore = create<AppState>((set) => ({
  isLoggedIn: false,
  username: '',
  login: (username) => set({ isLoggedIn: true, username }),
  logout: () => set({ isLoggedIn: false, username: '', borrowRecords: initialBorrow, wishList: initialWish }),

  borrowRecords: initialBorrow,
  addBorrow: (record) =>
    set((state) => ({
      borrowRecords: [...state.borrowRecords, { ...record, id: nextBorrowId++ }],
    })),
  updateBorrow: (id, record) =>
    set((state) => ({
      borrowRecords: state.borrowRecords.map((r) => (r.id === id ? { ...r, ...record } : r)),
    })),
  deleteBorrow: (id) =>
    set((state) => ({
      borrowRecords: state.borrowRecords.filter((r) => r.id !== id),
    })),

  wishList: initialWish,
  addWish: (item) =>
    set((state) => ({
      wishList: [...state.wishList, { ...item, id: nextWishId++ }],
    })),
  updateWish: (id, item) =>
    set((state) => ({
      wishList: state.wishList.map((i) => (i.id === id ? { ...i, ...item } : i)),
    })),
  deleteWish: (id) =>
    set((state) => ({
      wishList: state.wishList.filter((i) => i.id !== id),
    })),
}))
