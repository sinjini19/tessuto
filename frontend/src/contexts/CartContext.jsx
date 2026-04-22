import { createContext, useContext, useEffect, useMemo, useState } from "react";
import apiClient from "../api/client";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { token } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);

  async function refreshCart() {
    if (!token) {
      setCart(null);
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiClient.get("/cart");
      setCart(data.cart);
    } catch {
      setCart(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshCart();
  }, [token]);

  async function addItem(payload) {
    const { data } = await apiClient.post("/cart/items", payload);
    setCart(data.cart);
    return data;
  }

  async function updateItemQuantity(cartItemId, quantity) {
    const { data } = await apiClient.patch(`/cart/items/${cartItemId}`, { quantity });
    setCart(data.cart);
    return data;
  }

  async function removeItem(cartItemId) {
    const { data } = await apiClient.delete(`/cart/items/${cartItemId}`);
    setCart(data.cart);
    return data;
  }

  async function applyCoupon(code) {
    const { data } = await apiClient.post("/cart/coupon", { code });
    setCart(data.cart);
    return data;
  }

  async function clearCart() {
    const { data } = await apiClient.delete("/cart");
    setCart(data.cart);
    return data;
  }

  const value = useMemo(
    () => ({ cart, loading, refreshCart, addItem, updateItemQuantity, removeItem, applyCoupon, clearCart }),
    [cart, loading]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}