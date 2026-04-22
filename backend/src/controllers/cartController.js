const Cart = require("../models/Cart");
const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { recomputeCartTotals } = require("../utils/pricing");

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
}

function findVariant(product, size, color) {
  return product.variants.find((variant) => variant.size === size && variant.color === color);
}

function getProductPreviewImage(product, variant) {
  if (variant?.images?.[0]) return variant.images[0];
  if (product?.images?.[0]) return product.images[0];
  const mediaImage = product?.media?.find((item) => item.type === "image");
  return mediaImage?.url;
}

const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  await recomputeCartTotals(cart);
  await cart.save();
  res.json({ cart });
});

const addToCart = asyncHandler(async (req, res) => {
  const { productId, size, color, quantity = 1 } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product not found");
  }

  const variant = findVariant(product, size, color);
  if (!variant) {
    throw new ApiError(400, "Requested size/color variant does not exist");
  }

  if (variant.stock < quantity) {
    throw new ApiError(400, "Requested quantity exceeds available stock");
  }

  const cart = await getOrCreateCart(req.user._id);

  const existingItem = cart.items.find(
    (item) =>
      item.product.toString() === productId &&
      item.size === size &&
      item.color === color
  );

  if (existingItem) {
    const nextQuantity = existingItem.quantity + Number(quantity);
    if (nextQuantity > variant.stock) {
      throw new ApiError(400, "Requested quantity exceeds available stock");
    }

    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({
      product: product._id,
      name: product.name,
      image: getProductPreviewImage(product, variant),
      unitPrice: product.basePrice,
      discountPrice: product.discountPrice,
      size,
      color,
      quantity: Number(quantity)
    });
  }

  await recomputeCartTotals(cart);
  await cart.save();

  res.status(201).json({ message: "Item added to cart", cart });
});

const updateCartItemQuantity = asyncHandler(async (req, res) => {
  const { cartItemId } = req.params;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    throw new ApiError(400, "Quantity must be at least 1");
  }

  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(cartItemId);
  if (!item) {
    throw new ApiError(404, "Cart item not found");
  }

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) {
    throw new ApiError(400, "Product is no longer available");
  }

  const variant = findVariant(product, item.size, item.color);
  if (!variant) {
    throw new ApiError(400, "Product variant is no longer available");
  }

  if (variant.stock < quantity) {
    throw new ApiError(400, "Requested quantity exceeds available stock");
  }

  item.quantity = Number(quantity);

  await recomputeCartTotals(cart);
  await cart.save();

  res.json({ message: "Cart item updated", cart });
});

const removeFromCart = asyncHandler(async (req, res) => {
  const { cartItemId } = req.params;

  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((item) => item._id.toString() !== cartItemId);

  await recomputeCartTotals(cart);
  await cart.save();

  res.json({ message: "Item removed from cart", cart });
});

const applyCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;

  const cart = await getOrCreateCart(req.user._id);
  cart.couponCode = String(code || "").toUpperCase();

  await recomputeCartTotals(cart);
  await cart.save();

  res.json({ message: "Coupon applied", cart });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  cart.couponCode = undefined;
  await recomputeCartTotals(cart);
  await cart.save();

  res.json({ message: "Cart cleared", cart });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  applyCoupon,
  clearCart
};
