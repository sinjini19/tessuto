import { useState } from "react";
import { Link } from "react-router-dom";

import Loader from "../components/Loader";
import EmptyState from "../components/EmptyState";
import { useCart } from "../contexts/CartContext";

function CartPage() {
  const { cart, loading, updateItemQuantity, removeItem, applyCoupon } = useCart();
  const [coupon, setCoupon] = useState("");
  const [message, setMessage] = useState("");

  async function handleApplyCoupon() {
    try {
      await applyCoupon(coupon);
      setMessage("Coupon applied.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Coupon could not be applied.");
    }
  }

  if (loading) return <Loader label="Loading cart" />;

  if (!cart || cart.items.length === 0) {
    return <EmptyState title="Your cart is empty" subtitle="Add products from the collection to continue." />;
  }

  return (
    <div className="cart-page">
      <section className="cart-list">
        {cart.items.map((item) => (
          <article key={item._id} className="cart-item">
            <img src={item.image || "https://placehold.co/300x380?text=Tessuto"} alt={item.name} />
            <div>
              <h3>{item.name}</h3>
              <p>
                {item.size} / {item.color}
              </p>
              <p>Rs {item.discountPrice ?? item.unitPrice}</p>
              <label>
                Qty
                <input
                  type="number"
                  min="1"
                  className="field mini"
                  value={item.quantity}
                  onChange={(e) => updateItemQuantity(item._id, Number(e.target.value))}
                />
              </label>
              <button className="ghost-btn" onClick={() => removeItem(item._id)} type="button">
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>

      <aside className="cart-summary">
        <h2>Order Summary</h2>
        <p>Subtotal: Rs {cart.totals?.subtotal || 0}</p>
        <p>Discount: Rs {cart.totals?.discount || 0}</p>
        <h3>Total: Rs {cart.totals?.total || 0}</h3>

        <div className="coupon-row">
          <input
            className="field"
            placeholder="Coupon code"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value)}
          />
          <button type="button" className="ghost-btn" onClick={handleApplyCoupon}>
            Apply
          </button>
        </div>

        {message ? <p className="flash-msg">{message}</p> : null}

        <Link className="primary-btn" to="/checkout">
          Proceed To Checkout
        </Link>
      </aside>
    </div>
  );
}

export default CartPage;