const mongoose = require("mongoose");

const Order = require("../models/Order");
const Review = require("../models/Review");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

const listReviewsForProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product id");
  }

  const productObjectId = new mongoose.Types.ObjectId(productId);

  const reviews = await Review.find({ product: productObjectId, isApproved: true })
    .populate("user", "name")
    .sort({ createdAt: -1 });

  const summary = await Review.aggregate([
    { $match: { product: productObjectId, isApproved: true } },
    {
      $group: {
        _id: "$product",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    reviews,
    summary: summary[0] || { avgRating: 0, count: 0 }
  });
});

const upsertReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product id");
  }

  if (!rating || rating < 1 || rating > 5) {
    throw new ApiError(400, "Rating must be between 1 and 5");
  }

  const hasOrderedProduct = await Order.exists({
    user: req.user._id,
    orderItems: { $elemMatch: { product: productId } },
    status: { $in: ["paid", "shipped", "delivered"] }
  });

  if (!hasOrderedProduct) {
    throw new ApiError(403, "You can only review products you have purchased");
  }

  const review = await Review.findOneAndUpdate(
    { user: req.user._id, product: productId },
    { rating, comment, isApproved: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ message: "Review saved", review });
});

module.exports = {
  listReviewsForProduct,
  upsertReview
};