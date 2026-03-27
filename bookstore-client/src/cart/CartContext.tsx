/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Book } from '../types'
import type { CartLine, CartState } from './cartTypes'

type CartContextValue = {
  lines: CartLine[]
  totalQuantity: number
  totalPrice: number
  add: (book: Book, quantity?: number) => void
  setQuantity: (bookID: number, quantity: number) => void
  remove: (bookID: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

const STORAGE_KEY = 'bookstore.cart.v1'

function readInitialCart(): CartState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { lines: [] }
    const parsed = JSON.parse(raw) as CartState
    if (!parsed || !Array.isArray(parsed.lines)) return { lines: [] }
    return parsed
  } catch {
    return { lines: [] }
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>(() => readInitialCart())

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const value = useMemo<CartContextValue>(() => {
    const totalQuantity = state.lines.reduce((sum, l) => sum + l.quantity, 0)
    const totalPrice = state.lines.reduce((sum, l) => sum + l.quantity * l.book.price, 0)

    return {
      lines: state.lines,
      totalQuantity,
      totalPrice,
      add: (book, quantity = 1) => {
        const qty = Math.max(1, Math.floor(quantity))
        setState((prev) => {
          const idx = prev.lines.findIndex((l) => l.book.bookID === book.bookID)
          if (idx >= 0) {
            const next = [...prev.lines]
            next[idx] = { ...next[idx], quantity: next[idx].quantity + qty }
            return { lines: next }
          }
          return { lines: [...prev.lines, { book, quantity: qty }] }
        })
      },
      setQuantity: (bookID, quantity) => {
        const qty = Math.max(0, Math.floor(quantity))
        setState((prev) => {
          if (qty === 0) return { lines: prev.lines.filter((l) => l.book.bookID !== bookID) }
          return {
            lines: prev.lines.map((l) => (l.book.bookID === bookID ? { ...l, quantity: qty } : l)),
          }
        })
      },
      remove: (bookID) => setState((prev) => ({ lines: prev.lines.filter((l) => l.book.bookID !== bookID) })),
      clear: () => setState({ lines: [] }),
    }
  }, [state.lines])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

