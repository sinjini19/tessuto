const Coupon = require("../models/Coupon");

function getEffectivePrice(item) {
  if (typeof item.discountPrice === "number" && item.discountPrice >= 0) {
    return Math.min(item.discountPrice, item.unitPrice);
  }
  return item.unitPrice;
}

async function resolveCoupon(code, subtotal) {
  if (!code) {
    return { coupon: null, discount: 0 };
  }

  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) {
    return { coupon: null, discount: 0 };
  }

  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { coupon: null, discount: 0 };
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { coupon: null, discount: 0 };
  }

  if (subtotal < coupon.minOrderAmount) {
    return { coupon: null, discount: 0 };
  }

  let discount = 0;
  if (coupon.type === "percentage") {
    discount = (subtotal * coupon.value) / 100;
  } else {
    discount = coupon.value;
  }

  if (coupon.maxDiscount) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  discount = Math.min(discount, subtotal);

  return { coupon, discount };
}

async function recomputeCartTotals(cart) {
  const subtotal = cart.items.reduce(
    (sum, item) => sum + getEffectivePrice(item) * item.quantity,
    0
  );

  const { coupon, discount } = await resolveCoupon(cart.couponCode, subtotal);

  if (!coupon) {
    cart.couponCode = undefined;
  }

  cart.totals.subtotal = Number(subtotal.toFixed(2));
  cart.totals.discount = Number(discount.toFixed(2));
  cart.totals.total = Number((subtotal - discount).toFixed(2));

  return { subtotal, discount, coupon };
}

module.exports = {
  getEffectivePrice,
  resolveCoupon,
  recomputeCartTotals
};