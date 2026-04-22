const User = require("../models/User");
const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate("wishlist");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.json({ wishlist: user.wishlist });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product not found");
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const alreadyExists = user.wishlist.some((id) => id.toString() === productId);
  if (!alreadyExists) {
    user.wishlist.push(productId);
    await user.save();
  }

  await user.populate("wishlist");

  res.status(201).json({ message: "Added to wishlist", wishlist: user.wishlist });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.wishlist = user.wishlist.filter((id) => id.toString() !== productId);
  await user.save();

  await user.populate("wishlist");

  res.json({ message: "Removed from wishlist", wishlist: user.wishlist });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist
};