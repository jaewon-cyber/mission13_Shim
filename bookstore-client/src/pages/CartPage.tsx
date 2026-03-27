import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../cart/CartContext'

const LAST_BOOKS_URL_KEY = 'bookstore.lastBooksUrl.v1'

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`
}

export default function CartPage() {
  const cart = useCart()
  const navigate = useNavigate()

  const returnUrl = sessionStorage.getItem(LAST_BOOKS_URL_KEY) ?? '/'

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-3">
        <h1 className="mb-0">Your Cart</h1>
        <div className="ms-auto">
          <Link className="btn btn-outline-secondary" to={returnUrl}>
            Continue Shopping
          </Link>
        </div>
      </div>

      {cart.lines.length === 0 ? (
        <div className="alert alert-secondary">
          Your cart is empty.{' '}
          <Link to={returnUrl} className="alert-link">
            Continue shopping
          </Link>
          .
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <div className="table-responsive">
              <table className="table table-striped table-bordered align-middle">
                <thead className="table-dark">
                  <tr>
                    <th>Title</th>
                    <th className="text-end">Price</th>
                    <th className="text-center" style={{ width: 140 }}>
                      Qty
                    </th>
                    <th className="text-end">Subtotal</th>
                    <th className="text-center" style={{ width: 90 }}>
                      Remove
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cart.lines.map((l) => (
                    <tr key={l.book.bookID}>
                      <td>{l.book.title}</td>
                      <td className="text-end">{formatMoney(l.book.price)}</td>
                      <td className="text-center">
                        <input
                          className="form-control text-center"
                          type="number"
                          min={1}
                          value={l.quantity}
                          onChange={(e) => cart.setQuantity(l.book.bookID, Number(e.target.value))}
                        />
                      </td>
                      <td className="text-end">{formatMoney(l.quantity * l.book.price)}</td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => cart.remove(l.book.bookID)}
                        >
                          X
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h6 card-title mb-3">Order Summary</h2>
                <div className="d-flex justify-content-between mb-2">
                  <span>Items</span>
                  <span className="fw-semibold">{cart.totalQuantity}</span>
                </div>
                <div className="d-flex justify-content-between mb-3">
                  <span>Total</span>
                  <span className="fw-semibold">{formatMoney(cart.totalPrice)}</span>
                </div>

                <div className="d-grid gap-2">
                  <button type="button" className="btn btn-outline-danger" onClick={() => cart.clear()}>
                    Clear Cart
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => navigate(returnUrl)}>
                    Continue Shopping
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

