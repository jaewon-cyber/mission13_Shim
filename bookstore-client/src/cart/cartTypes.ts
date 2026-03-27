import type { Book } from '../types'

export type CartLine = {
  book: Book
  quantity: number
}

export type CartState = {
  lines: CartLine[]
}

