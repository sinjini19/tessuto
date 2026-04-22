import { useState } from "react";
import { useNavigate } from "react-router-dom";

import apiClient from "../api/client";
import { useCart } from "../contexts/CartContext";

function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, refreshCart } = useCart();
  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India"
  });
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);

  async function handleCheckout(event) {
    event.preventDefault();
    setProcessing(true);
    setMessage("");

    try {
      const orderResponse = await apiClient.post("/orders", { shippingAddress: address });
      const orderId = orderResponse.data.order._id;

      await apiClient.post("/payments/create-order", { orderId, method: "upi" });
      await apiClient.post("/payments/verify", {
        orderId,
        paymentId: `mock_${Date.now()}`,
        success: true
      });

      await refreshCart();
      navigate("/profile", { state: { notice: "Order placed successfully." } });
    } catch (error) {
      setMessage(error.response?.data?.message || "Checkout failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  }

  if (!cart || !cart.items?.length) {
    return <p>Your cart is empty.</p>;
  }

  return (
    <form className="checkout-page" onSubmit={handleCheckout}>
      <section className="checkout-form">
        <h1>Checkout</h1>

        <input
          className="field"
          placeholder="Full Name"
          value={address.fullName}
          onChange={(e) => setAddress((prev) => ({ ...prev, fullName: e.target.value }))}
          required
        />
        <input
          className="field"
          placeholder="Phone"
          value={address.phone}
          onChange={(e) => setAddress((prev) => ({ ...prev, phone: e.target.value }))}
          required
        />
        <input
          className="field"
          placeholder="Address Line"
          value={address.line1}
          onChange={(e) => setAddress((prev) => ({ ...prev, line1: e.target.value }))}
          required
        />
        <input
          className="field"
          placeholder="City"
          value={address.city}
          onChange={(e) => setAddress((prev) => ({ ...prev, city: e.target.value }))}
          required
        />
        <input
          className="field"
          placeholder="State"
          value={address.state}
          onChange={(e) => setAddress((prev) => ({ ...prev, state: e.target.value }))}
          required
        />
        <input
          className="field"
          placeholder="Postal Code"
          value={address.postalCode}
          onChange={(e) => setAddress((prev) => ({ ...prev, postalCode: e.target.value }))}
          required
        />

        <button className="primary-btn" type="submit" disabled={processing}>
          {processing ? "Placing Order..." : "Place Order"}
        </button>

        {message ? <p className="flash-msg">{message}</p> : null}
      </section>

      <aside className="cart-summary">
        <h2>Payable</h2>
        <p>Subtotal: Rs {cart.totals?.subtotal || 0}</p>
        <p>Discount: Rs {cart.totals?.discount || 0}</p>
        <h3>Total: Rs {cart.totals?.total || 0}</h3>
      </aside>
    </form>
  );
}

export default CheckoutPage;