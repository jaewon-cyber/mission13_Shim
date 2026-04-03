import type { Book, BooksResponse } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000'

export async function fetchBooks(args: {
  page: number
  pageSize: number
  sort: 'title_asc' | 'title_desc'
  category?: string | null
}): Promise<BooksResponse> {
  const params = new URLSearchParams()
  params.set('page', String(args.page))
  params.set('pageSize', String(args.pageSize))
  params.set('sort', args.sort)
  if (args.category) params.set('category', args.category)

  const response = await fetch(`${API_BASE_URL}/api/books?${params.toString()}`)
  if (!response.ok) throw new Error('Unable to fetch books from the API.')
  return response.json()
}

export async function fetchCategories(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/api/categories`)
  if (!response.ok) throw new Error('Unable to fetch categories from the API.')
  return response.json()
}

export async function fetchBookById(id: number): Promise<Book> {
  const response = await fetch(`${API_BASE_URL}/api/books/${id}`)
  if (!response.ok) throw new Error('Unable to fetch book.')
  return response.json()
}

export async function createBook(book: Omit<Book, 'bookID'>): Promise<Book> {
  const response = await fetch(`${API_BASE_URL}/api/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book),
  })
  if (!response.ok) throw new Error('Unable to create book.')
  return response.json()
}

export async function updateBook(id: number, book: Book): Promise<Book> {
  const response = await fetch(`${API_BASE_URL}/api/books/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book),
  })
  if (!response.ok) throw new Error('Unable to update book.')
  return response.json()
}

export async function deleteBook(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/books/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Unable to delete book.')
}

