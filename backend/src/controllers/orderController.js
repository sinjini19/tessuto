const Cart = require("../models/Cart");
const Coupon = require("../models/Coupon");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getEffectivePrice, recomputeCartTotals } = require("../utils/pricing");

async function resolveShippingAddress(userId, body) {
  if (body.shippingAddress) {
    return body.shippingAddress;
  }

  if (!body.addressId) {
    throw new ApiError(400, "shippingAddress or addressId is required");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const address = user.addresses.id(body.addressId);
  if (!address) {
    throw new ApiError(400, "Selected address does not exist");
  }

  return {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country
  };
}

async function reserveStock(items) {
  for (const item of items) {
    const result = await Product.updateOne(
      {
        _id: item.product,
        "variants.size": item.size,
        "variants.color": item.color,
        "variants.stock": { $gte: item.quantity }
      },
      {
        $inc: { "variants.$.stock": -item.quantity }
      }
    );

    if (result.modifiedCount !== 1) {
      throw new ApiError(
        400,
        `Insufficient stock for ${item.name} (${item.size}/${item.color})`
      );
    }
  }
}

async function restoreStock(items) {
  for (const item of items) {
    await Product.updateOne(
      {
        _id: item.product,
        "variants.size": item.size,
        "variants.color": item.color
      },
      {
        $inc: { "variants.$.stock": item.quantity }
      }
    );
  }
}

const createOrderFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, "Cart is empty");
  }

  await recomputeCartTotals(cart);

  const shippingAddress = await resolveShippingAddress(req.user._id, req.body);

  const orderItems = cart.items.map((item) => {
    const effectivePrice = getEffectivePrice(item);
    const lineTotal = Number((effectivePrice * item.quantity).toFixed(2));

    return {
      product: item.product,
      name: item.name,
      image: item.image,
      unitPrice: item.unitPrice,
      discountPrice: item.discountPrice,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      lineTotal
    };
  });

  await reserveStock(orderItems);

  const shipping = Number(req.body.shipping || 0);
  const tax = Number(req.body.tax || 0);

  const subtotal = Number(cart.totals.subtotal || 0);
  const discount = Number(cart.totals.discount || 0);
  const total = Number((subtotal - discount + shipping + tax).toFixed(2));

  const order = await Order.create({
    user: req.user._id,
    orderItems,
    shippingAddress,
    pricing: {
      subtotal,
      discount,
      shipping,
      tax,
      total
    },
    couponCode: cart.couponCode,
    statusHistory: [{ status: "pending", note: "Order created" }]
  });

  if (cart.couponCode) {
    await Coupon.updateOne({ code: cart.couponCode }, { $inc: { usedCount: 1 } });
  }

  cart.items = [];
  cart.couponCode = undefined;
  cart.totals = { subtotal: 0, discount: 0, total: 0 };
  await cart.save();

  res.status(201).json({ message: "Order created", order });
});

const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

const getMyOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  res.json({ order });
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (["shipped", "delivered", "cancelled"].includes(order.status)) {
    throw new ApiError(400, "Order cannot be cancelled in current state");
  }

  order.status = "cancelled";
  order.statusHistory.push({ status: "cancelled", note: "Cancelled by customer" });
  await order.save();

  await restoreStock(order.orderItems);

  res.json({ message: "Order cancelled", order });
});

module.exports = {
  createOrderFromCart,
  listMyOrders,
  getMyOrder,
  cancelMyOrder
};