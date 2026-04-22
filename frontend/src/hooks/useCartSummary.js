import { useMemo } from "react";
import { useCart } from "../contexts/CartContext";

export default function useCartSummary() {
  const { cart } = useCart();

  return useMemo(() => {
    const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
    const subtotal = cart?.totals?.subtotal || 0;
    const discount = cart?.totals?.discount || 0;
    const total = cart?.totals?.total || 0;

    return { count, subtotal, discount, total };
  }, [cart]);
}