import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { fetchBooks, fetchCategories } from '../api/bookstoreApi'
import { useCart } from '../cart/CartContext'
import type { Book } from '../types'

const LAST_BOOKS_URL_KEY = 'bookstore.lastBooksUrl.v1'

function toInt(value: string | null, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`
}

export default function BooksPage() {
  const cart = useCart()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const page = Math.max(1, toInt(searchParams.get('page'), 1))
  const pageSize = Math.min(50, Math.max(1, toInt(searchParams.get('pageSize'), 5)))
  const sort = (searchParams.get('sort') ?? 'title_asc') as 'title_asc' | 'title_desc'
  const category = searchParams.get('category')

  const [books, setBooks] = useState<Book[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [totalBooks, setTotalBooks] = useState(0)
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages],
  )

  // Persist "where you were" so Cart can return you here.
  useEffect(() => {
    sessionStorage.setItem(LAST_BOOKS_URL_KEY, location.pathname + location.search)
  }, [location.pathname, location.search])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')

      try {
        const [booksData, cats] = await Promise.all([
          fetchBooks({ page, pageSize, sort, category }),
          categories.length ? Promise.resolve(categories) : fetchCategories(),
        ])

        if (cancelled) return
        setBooks(booksData.books)
        setTotalPages(booksData.totalPages)
        setTotalBooks(booksData.totalBooks)
        if (!categories.length) setCategories(cats)
      } catch {
        if (cancelled) return
        setError('Could not load books. Make sure the API is running on localhost:5000.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, sort, category])

  const toastButtonRef = useRef<HTMLButtonElement | null>(null)

  const setParam = (next: Record<string, string | null>, resetPage = false) => {
    const sp = new URLSearchParams(searchParams)
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === '') sp.delete(k)
      else sp.set(k, v)
    }
    if (resetPage) sp.set('page', '1')
    setSearchParams(sp)
  }

  const cartSummary = (
    <div className="card shadow-sm">
      <div className="card-body">
        <h2 className="h6 card-title mb-2">Cart Summary</h2>
        <div className="d-flex justify-content-between">
          <span>Items</span>
          <span className="fw-semibold">{cart.totalQuantity}</span>
        </div>
        <div className="d-flex justify-content-between">
          <span>Total</span>
          <span className="fw-semibold">{formatMoney(cart.totalPrice)}</span>
        </div>
        <div className="mt-3 d-grid gap-2">
          <Link className="btn btn-primary" to="/cart">
            View Cart
          </Link>
          <button
            type="button"
            className="btn btn-outline-secondary"
            data-bs-toggle="offcanvas"
            data-bs-target="#cartOffcanvas"
            aria-controls="cartOffcanvas"
          >
            Quick View (Offcanvas)
          </button>
        </div>
      </div>
    </div>
  )

  const categoriesCard = (
    <div className="card shadow-sm">
      <div className="card-body">
        <h2 className="h6 card-title mb-2">Categories</h2>
        <div className="list-group">
          <button
            type="button"
            className={`list-group-item list-group-item-action ${!category ? 'active' : ''}`}
            onClick={() => setParam({ category: null }, true)}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`list-group-item list-group-item-action ${category === c ? 'active' : ''}`}
              onClick={() => setParam({ category: c }, true)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-3">
        <h1 className="mb-0">Online Bookstore</h1>
        <div className="ms-auto d-flex gap-2">
          <Link className="btn btn-outline-secondary" to="/adminbooks">
            Admin
          </Link>
          <Link className="btn btn-outline-primary" to="/cart">
            Cart ({cart.totalQuantity})
          </Link>
        </div>
      </div>

      <div className="row g-4">
        <aside className="col-12 col-lg-3">
          <div className="d-grid gap-3">
            {categoriesCard}
            {cartSummary}
          </div>
        </aside>

        <main className="col-12 col-lg-9">
          <div className="row g-3 align-items-end mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label mb-1">Results per page</label>
              <select
                className="form-select"
                value={pageSize}
                onChange={(e) => setParam({ pageSize: e.target.value }, true)}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={15}>15</option>
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label mb-1">Sort by title</label>
              <select
                className="form-select"
                value={sort}
                onChange={(e) => setParam({ sort: e.target.value }, true)}
              >
                <option value="title_asc">A to Z</option>
                <option value="title_desc">Z to A</option>
              </select>
            </div>

            <div className="col-12 col-md-4 text-md-end">
              <div className="fw-semibold">Total Books: {totalBooks}</div>
              {category && <div className="text-muted small">Filtered: {category}</div>}
            </div>
          </div>

          {loading && <div className="alert alert-info">Loading books...</div>}
          {error && <div className="alert alert-danger">{error}</div>}

          {!loading && !error && (
            <>
              <div className="table-responsive">
                <table className="table table-striped table-bordered align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Title</th>
                      <th>Author</th>
                      <th>Publisher</th>
                      <th>ISBN</th>
                      <th>Classification</th>
                      <th>Category</th>
                      <th>Pages</th>
                      <th>Price</th>
                      <th className="text-center">Cart</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((book) => (
                      <tr key={book.bookID}>
                        <td>{book.title}</td>
                        <td>{book.author}</td>
                        <td>{book.publisher}</td>
                        <td>{book.isbn}</td>
                        <td>{book.classification}</td>
                        <td>{book.category}</td>
                        <td>{book.pageCount}</td>
                        <td>{formatMoney(book.price)}</td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => {
                              cart.add(book, 1)
                              toastButtonRef.current?.click()
                            }}
                          >
                            Add
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-center align-items-center gap-3">
                <button
                  className="btn btn-outline-primary"
                  onClick={() => setParam({ page: String(Math.max(1, page - 1)) })}
                  disabled={page === 1}
                >
                  Previous
                </button>

                <nav aria-label="Books pagination">
                  <ul className="pagination mb-0">
                    {pageNumbers.map((pageNumber) => (
                      <li
                        key={pageNumber}
                        className={`page-item ${pageNumber === page ? 'active' : ''}`}
                      >
                        <button
                          className="page-link"
                          onClick={() => setParam({ page: String(pageNumber) })}
                        >
                          {pageNumber}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>

                <button
                  className="btn btn-outline-primary"
                  onClick={() => setParam({ page: String(Math.min(totalPages, page + 1)) })}
                  disabled={page >= totalPages}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Offcanvas: new Bootstrap feature */}
      <div
        className="offcanvas offcanvas-end"
        tabIndex={-1}
        id="cartOffcanvas"
        aria-labelledby="cartOffcanvasLabel"
      >
        <div className="offcanvas-header">
          <h2 className="h5 offcanvas-title" id="cartOffcanvasLabel">
            Cart (Quick View)
          </h2>
          <button type="button" className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close" />
        </div>
        <div className="offcanvas-body">
          {cart.lines.length === 0 ? (
            <div className="text-muted">Your cart is empty.</div>
          ) : (
            <ul className="list-group mb-3">
              {cart.lines.map((l) => (
                <li key={l.book.bookID} className="list-group-item d-flex justify-content-between">
                  <div className="me-2">
                    <div className="fw-semibold">{l.book.title}</div>
                    <div className="small text-muted">
                      {l.quantity} × {formatMoney(l.book.price)}
                    </div>
                  </div>
                  <div className="fw-semibold">{formatMoney(l.quantity * l.book.price)}</div>
                </li>
              ))}
            </ul>
          )}
          <div className="d-flex justify-content-between">
            <span className="fw-semibold">Total</span>
            <span className="fw-semibold">{formatMoney(cart.totalPrice)}</span>
          </div>
          <div className="mt-3 d-grid">
            <Link className="btn btn-primary" to="/cart" data-bs-dismiss="offcanvas">
              Go to Cart
            </Link>
          </div>
        </div>
      </div>

      {/* Toast: new Bootstrap feature */}
      <div className="position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1080 }}>
        <button
          ref={toastButtonRef}
          type="button"
          className="d-none"
          data-bs-toggle="toast"
          data-bs-target="#addedToast"
          aria-controls="addedToast"
        />
        <div
          id="addedToast"
          className="toast"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          data-bs-delay="2000"
        >
          <div className="toast-header">
            <strong className="me-auto">Cart</strong>
            <small className="text-muted">now</small>
            <button type="button" className="btn-close" data-bs-dismiss="toast" aria-label="Close" />
          </div>
          <div className="toast-body">Added to cart.</div>
        </div>
      </div>
    </div>
  )
}

