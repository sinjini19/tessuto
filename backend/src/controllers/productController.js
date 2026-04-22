const Category = require("../models/Category");
const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

function normalizeStringArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isVideoUrl(url) {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.startsWith("data:video/");
}

function normalizeMedia(inputMedia, fallbackImages) {
  const mediaList = Array.isArray(inputMedia)
    ? inputMedia
    : normalizeStringArray(fallbackImages).map((url) => ({ type: "image", url }));

  return mediaList
    .map((item) => {
      if (typeof item === "string") {
        const cleanUrl = item.trim();
        return cleanUrl
          ? {
              type: isVideoUrl(cleanUrl) ? "video" : "image",
              url: cleanUrl
            }
          : null;
      }

      if (!item || !item.url) return null;

      const cleanUrl = String(item.url).trim();
      if (!cleanUrl) return null;

      const type = item.type === "video" || item.type === "image"
        ? item.type
        : isVideoUrl(cleanUrl)
          ? "video"
          : "image";

      return {
        type,
        url: cleanUrl,
        alt: item.alt ? String(item.alt).trim() : undefined
      };
    })
    .filter(Boolean);
}

function normalizeVariants(variants) {
  if (!Array.isArray(variants)) return [];

  return variants.map((variant) => ({
    ...variant,
    images: normalizeStringArray(variant.images)
  }));
}

function makeSlug(input) {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ categories });
});

const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    size,
    color,
    sort = "newest",
    page = 1,
    limit = 12,
    includeInactive = "false"
  } = req.query;

  const query = {};

  if (includeInactive !== "true") {
    query.isActive = true;
  }

  if (search) {
    query.name = { $regex: search, $options: "i" };
  }

  if (category) {
    query.category = category;
  }

  if (minPrice || maxPrice) {
    query.basePrice = {};
    if (minPrice) query.basePrice.$gte = Number(minPrice);
    if (maxPrice) query.basePrice.$lte = Number(maxPrice);
  }

  if (size || color) {
    query.variants = {
      $elemMatch: {
        ...(size ? { size } : {}),
        ...(color ? { color } : {})
      }
    };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    name_asc: { name: 1 },
    name_desc: { name: -1 }
  };

  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const [items, total] = await Promise.all([
    Product.find(query)
      .populate("category", "name slug")
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limitNumber),
    Product.countDocuments(query)
  ]);

  res.json({
    items,
    pagination: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPages: Math.ceil(total / limitNumber)
    }
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;

  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne(query).populate("category", "name slug");
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  res.json({ product });
});

const createProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.slug = makeSlug(payload.slug || payload.name);

  if (!payload.slug) {
    throw new ApiError(400, "Product name is required");
  }

  const slugExists = await Product.findOne({ slug: payload.slug });
  if (slugExists) {
    payload.slug = `${payload.slug}-${Date.now()}`;
  }

  payload.tags = normalizeStringArray(payload.tags);
  payload.variants = normalizeVariants(payload.variants);
  payload.media = normalizeMedia(payload.media, payload.images);
  payload.images = payload.media
    .filter((item) => item.type === "image")
    .map((item) => item.url);

  const product = await Product.create(payload);
  res.status(201).json({ message: "Product created", product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const payload = { ...req.body };

  if (payload.slug || payload.name) {
    payload.slug = makeSlug(payload.slug || payload.name);
  }

  if (payload.tags !== undefined) {
    payload.tags = normalizeStringArray(payload.tags);
  }

  if (payload.variants !== undefined) {
    payload.variants = normalizeVariants(payload.variants);
  }

  if (payload.media !== undefined || payload.images !== undefined) {
    payload.media = normalizeMedia(payload.media, payload.images);
    payload.images = payload.media
      .filter((item) => item.type === "image")
      .map((item) => item.url);
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  Object.assign(product, payload);
  await product.save();

  res.json({ message: "Product updated", product });
});

const setProductStatus = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { isActive } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  product.isActive = Boolean(isActive);
  await product.save();

  res.json({ message: "Product status updated", product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const product = await Product.findByIdAndDelete(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  res.json({ message: "Product deleted" });
});

module.exports = {
  listCategories,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  setProductStatus,
  deleteProduct
};
