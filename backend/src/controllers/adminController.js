const Category = require("../models/Category");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const SALES_STATUSES = ["paid", "shipped", "delivered"];

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

const listUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNumber = Number(page);
  const limitNumber = Number(limit);

  const [users, total] = await Promise.all([
    User.find({})
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber),
    User.countDocuments({})
  ]);

  res.json({
    users,
    pagination: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPages: Math.ceil(total / limitNumber)
    }
  });
});

const listOrders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = status ? { status } : {};

  const orders = await Order.find(query)
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  res.json({ orders });
});

const listProducts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, search } = req.query;
  const pageNumber = Number(page);
  const limitNumber = Number(limit);

  const query = search
    ? { name: { $regex: String(search), $options: "i" } }
    : {};

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber),
    Product.countDocuments(query)
  ]);

  res.json({
    products,
    pagination: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPages: Math.ceil(total / limitNumber)
    }
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { status, note } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  order.status = status;
  order.statusHistory.push({ status, note: note || "Updated by admin" });

  if (status === "paid") {
    order.payment.status = "paid";
    order.payment.paidAt = order.payment.paidAt || new Date();
  }

  await order.save();

  res.json({ message: "Order status updated", order });
});

const dashboardStats = asyncHandler(async (req, res) => {
  const [users, products, orders, paidOrders] = await Promise.all([
    User.countDocuments({}),
    Product.countDocuments({}),
    Order.countDocuments({}),
    Order.find({ status: { $in: SALES_STATUSES } }).select("pricing.total")
  ]);

  const revenue = paidOrders.reduce((sum, order) => sum + Number(order.pricing.total || 0), 0);

  res.json({
    stats: {
      users,
      products,
      orders,
      revenue: Number(revenue.toFixed(2))
    }
  });
});

const salesOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = startOfDay(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));

  const [dailySales, orderStatusBreakdown, topProducts, lowStockProducts] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $in: SALES_STATUSES }, createdAt: { $gte: start } } },
      {
        $group: {
          _id: {
            y: { $year: "$createdAt" },
            m: { $month: "$createdAt" },
            d: { $dayOfMonth: "$createdAt" }
          },
          orders: { $sum: 1 },
          revenue: { $sum: "$pricing.total" }
        }
      },
      { $sort: { "_id.y": 1, "_id.m": 1, "_id.d": 1 } }
    ]),
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]),
    Order.aggregate([
      { $match: { status: { $in: SALES_STATUSES } } },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$orderItems.product",
          name: { $first: "$orderItems.name" },
          quantity: { $sum: "$orderItems.quantity" },
          revenue: { $sum: "$orderItems.lineTotal" }
        }
      },
      { $sort: { quantity: -1 } },
      { $limit: 8 }
    ]),
    Product.aggregate([
      { $unwind: "$variants" },
      {
        $group: {
          _id: "$_id",
          name: { $first: "$name" },
          totalStock: { $sum: "$variants.stock" }
        }
      },
      { $match: { totalStock: { $lte: 10 } } },
      { $sort: { totalStock: 1 } },
      { $limit: 8 }
    ])
  ]);

  const labels = [];
  const seriesMap = new Map();

  for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
    const day = startOfDay(new Date(start.getTime() + dayOffset * 24 * 60 * 60 * 1000));
    const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    labels.push(day.toLocaleDateString("en-IN", { month: "short", day: "numeric" }));
    seriesMap.set(key, { orders: 0, revenue: 0 });
  }

  dailySales.forEach((item) => {
    const key = `${item._id.y}-${item._id.m}-${item._id.d}`;
    if (!seriesMap.has(key)) return;
    seriesMap.set(key, {
      orders: item.orders,
      revenue: Number(Number(item.revenue || 0).toFixed(2))
    });
  });

  const daily = labels.map((label, index) => {
    const day = startOfDay(new Date(start.getTime() + index * 24 * 60 * 60 * 1000));
    const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    const point = seriesMap.get(key) || { orders: 0, revenue: 0 };
    return { label, ...point };
  });

  const status = orderStatusBreakdown.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.json({
    sales: {
      daily,
      status,
      topProducts,
      lowStockProducts
    }
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, slug } = req.body;

  const resolvedSlug = String(slug || name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  const exists = await Category.findOne({ slug: resolvedSlug });
  if (exists) {
    throw new ApiError(409, "Category slug already exists");
  }

  const category = await Category.create({ name, slug: resolvedSlug });
  res.status(201).json({ message: "Category created", category });
});

const updateInventory = asyncHandler(async (req, res) => {
  const { productId, variantId, stock } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const variant = product.variants.id(variantId);
  if (!variant) {
    throw new ApiError(404, "Product variant not found");
  }

  variant.stock = Number(stock);
  await product.save();

  res.json({ message: "Inventory updated", product });
});

module.exports = {
  listUsers,
  listOrders,
  listProducts,
  updateOrderStatus,
  dashboardStats,
  salesOverview,
  createCategory,
  updateInventory
};