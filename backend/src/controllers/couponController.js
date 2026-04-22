const Coupon = require("../models/Coupon");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { resolveCoupon } = require("../utils/pricing");

const createCoupon = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.code = String(payload.code).toUpperCase().trim();

  const exists = await Coupon.findOne({ code: payload.code });
  if (exists) {
    throw new ApiError(409, "Coupon code already exists");
  }

  const coupon = await Coupon.create(payload);
  res.status(201).json({ message: "Coupon created", coupon });
});

const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 });
  res.json({ coupons });
});

const updateCoupon = asyncHandler(async (req, res) => {
  const { couponId } = req.params;

  const coupon = await Coupon.findById(couponId);
  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  Object.assign(coupon, req.body);
  await coupon.save();

  res.json({ message: "Coupon updated", coupon });
});

const validateCouponForAmount = asyncHandler(async (req, res) => {
  const { code, amount } = req.body;
  const subtotal = Number(amount || 0);

  const { coupon, discount } = await resolveCoupon(code, subtotal);

  if (!coupon) {
    return res.status(400).json({ message: "Coupon is not valid for this order" });
  }

  res.json({
    message: "Coupon is valid",
    coupon,
    discount,
    payable: Number((subtotal - discount).toFixed(2))
  });
});

module.exports = {
  createCoupon,
  listCoupons,
  updateCoupon,
  validateCouponForAmount
};