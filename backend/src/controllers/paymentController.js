const crypto = require("crypto");

const Order = require("../models/Order");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const createPaymentOrder = asyncHandler(async (req, res) => {
  const { orderId, method = "upi" } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.payment.status === "paid") {
    throw new ApiError(400, "Order is already paid");
  }

  const paymentOrderId = `payorder_${crypto.randomBytes(8).toString("hex")}`;

  order.payment.provider = env.paymentProvider;
  order.payment.paymentOrderId = paymentOrderId;
  order.payment.method = method;
  order.payment.status = "pending";
  await order.save();

  res.json({
    message: "Payment order created",
    payment: {
      provider: env.paymentProvider,
      paymentOrderId,
      amount: order.pricing.total,
      currency: "INR"
    }
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature, success } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // Replace mock branch with Razorpay/Stripe signature verification.
  if (success) {
    order.payment.status = "paid";
    order.payment.paymentId = paymentId || `payment_${Date.now()}`;
    order.payment.signature = signature;
    order.payment.paidAt = new Date();
    order.status = "paid";
    order.statusHistory.push({ status: "paid", note: "Payment verified" });
  } else {
    order.payment.status = "failed";
    order.statusHistory.push({ status: order.status, note: "Payment failed" });
  }

  await order.save();

  res.json({ message: "Payment processed", order });
});

module.exports = {
  createPaymentOrder,
  verifyPayment
};