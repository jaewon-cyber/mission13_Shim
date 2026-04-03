import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchBooks, createBook, updateBook, deleteBook } from '../api/bookstoreApi'
import type { Book } from '../types'

type BookFormData = Omit<Book, 'bookID'>

const emptyForm: BookFormData = {
  title: '',
  author: '',
  publisher: '',
  isbn: '',
  classification: '',
  category: '',
  pageCount: 0,
  price: 0,
}

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`
}

export default function AdminBooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [totalBooks, setTotalBooks] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [formData, setFormData] = useState<BookFormData>(emptyForm)
  const [showForm, setShowForm] = useState(false)

  const pageSize = 10

  const loadBooks = async (p = page) => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchBooks({ page: p, pageSize, sort: 'title_asc' })
      setBooks(data.books)
      setTotalBooks(data.totalBooks)
    } catch {
      setError('Could not load books.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBooks(page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  const totalPages = Math.ceil(totalBooks / pageSize)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }))
  }

  const openAddForm = () => {
    setEditingBook(null)
    setFormData(emptyForm)
    setShowForm(true)
    setSuccess('')
  }

  const openEditForm = (book: Book) => {
    setEditingBook(book)
    setFormData({
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      isbn: book.isbn,
      classification: book.classification,
      category: book.category,
      pageCount: book.pageCount,
      price: book.price,
    })
    setShowForm(true)
    setSuccess('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      if (editingBook) {
        await updateBook(editingBook.bookID, { ...formData, bookID: editingBook.bookID })
        setSuccess(`"${formData.title}" updated successfully.`)
      } else {
        await createBook(formData)
        setSuccess(`"${formData.title}" added successfully.`)
      }
      setShowForm(false)
      setFormData(emptyForm)
      setEditingBook(null)
      loadBooks(page)
    } catch {
      setError(editingBook ? 'Failed to update book.' : 'Failed to add book.')
    }
  }

  const handleDelete = async (book: Book) => {
    if (!confirm(`Are you sure you want to delete "${book.title}"?`)) return
    setError('')
    setSuccess('')
    try {
      await deleteBook(book.bookID)
      setSuccess(`"${book.title}" deleted.`)
      loadBooks(page)
    } catch {
      setError('Failed to delete book.')
    }
  }

  const cancelForm = () => {
    setShowForm(false)
    setFormData(emptyForm)
    setEditingBook(null)
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-3">
        <h1 className="mb-0">Admin: Manage Books</h1>
        <div className="ms-auto d-flex gap-2">
          <Link className="btn btn-outline-secondary" to="/">
            Back to Store
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <button className="btn btn-primary mb-3" onClick={openAddForm}>
        + Add New Book
      </button>

      {showForm && (
        <div className="card mb-4">
          <div className="card-body">
            <h2 className="h5 card-title mb-3">
              {editingBook ? `Edit: ${editingBook.title}` : 'Add New Book'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Title</label>
                  <input className="form-control" name="title" value={formData.title} onChange={handleInputChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Author</label>
                  <input className="form-control" name="author" value={formData.author} onChange={handleInputChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Publisher</label>
                  <input className="form-control" name="publisher" value={formData.publisher} onChange={handleInputChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">ISBN</label>
                  <input className="form-control" name="isbn" value={formData.isbn} onChange={handleInputChange} required />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Classification</label>
                  <input className="form-control" name="classification" value={formData.classification} onChange={handleInputChange} required />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Category</label>
                  <input className="form-control" name="category" value={formData.category} onChange={handleInputChange} required />
                </div>
                <div className="col-md-2">
                  <label className="form-label">Pages</label>
                  <input className="form-control" type="number" name="pageCount" value={formData.pageCount} onChange={handleInputChange} min={1} required />
                </div>
                <div className="col-md-2">
                  <label className="form-label">Price</label>
                  <input className="form-control" type="number" step="0.01" name="price" value={formData.price} onChange={handleInputChange} min={0} required />
                </div>
              </div>
              <div className="mt-3 d-flex gap-2">
                <button type="submit" className="btn btn-success">
                  {editingBook ? 'Save Changes' : 'Add Book'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={cancelForm}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="alert alert-info">Loading books...</div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-striped table-bordered align-middle">
              <thead className="table-dark">
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Category</th>
                  <th>Pages</th>
                  <th>Price</th>
                  <th className="text-center" style={{ width: 160 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.bookID}>
                    <td>{book.bookID}</td>
                    <td>{book.title}</td>
                    <td>{book.author}</td>
                    <td>{book.category}</td>
                    <td>{book.pageCount}</td>
                    <td>{formatMoney(book.price)}</td>
                    <td className="text-center">
                      <div className="d-flex gap-1 justify-content-center">
                        <button className="btn btn-sm btn-warning" onClick={() => openEditForm(book)}>
                          Edit
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(book)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="d-flex justify-content-center">
              <nav>
                <ul className="pagination">
                  <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage((p) => Math.max(1, p - 1))}>
                      Previous
                    </button>
                  </li>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
                      <button className="page-link" onClick={() => setPage(p)}>
                        {p}
                      </button>
                    </li>
                  ))}
                  <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                      Next
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          )}
        </>
      )}
    </div>
  )
}
