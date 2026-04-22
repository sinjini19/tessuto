const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const env = require("./env");

let memoryServer;

async function seedFallbackData() {
  const User = require("../models/User");
  const Category = require("../models/Category");
  const Product = require("../models/Product");

  const adminEmail = "admin@tessuto.local";
  const adminPassword = "Admin@12345";

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: "Tessuto Admin",
      email: adminEmail,
      password: adminPassword,
      role: "admin"
    });
  }

  let womenCategory = await Category.findOne({ slug: "women" });
  if (!womenCategory) {
    womenCategory = await Category.create({ name: "Women", slug: "women" });
  }

  const existingProduct = await Product.findOne({ slug: "ivory-drape-gown" });
  if (!existingProduct) {
    await Product.create({
      name: "Ivory Drape Gown",
      slug: "ivory-drape-gown",
      description: "Signature drape gown with fluid movement and modern occasion styling.",
      category: womenCategory._id,
      basePrice: 8999,
      discountPrice: 7499,
      isActive: true,
      featured: true,
      media: [
        {
          type: "video",
          url: "https://tessuto.in/cdn/shop/videos/c/vp/04440555c9c04419a503147c6c723ce4/04440555c9c04419a503147c6c723ce4.HD-1080p-7.2Mbps-41338711.mp4?v=0",
          alt: "Ivory drape gown video"
        },
        {
          type: "image",
          url: "https://tessuto.in/cdn/shop/files/2_e5a58333-6e1f-4632-b132-47a8864dee34.png?v=1737748950&width=1100",
          alt: "Ivory drape gown image"
        }
      ],
      images: [
        "https://tessuto.in/cdn/shop/files/2_e5a58333-6e1f-4632-b132-47a8864dee34.png?v=1737748950&width=1100"
      ],
      variants: [
        { size: "S", color: "Ivory", stock: 8, sku: "IDG-S-IV" },
        { size: "M", color: "Ivory", stock: 10, sku: "IDG-M-IV" }
      ]
    });
  }

  console.log(`Fallback admin ready -> email: ${adminEmail}, password: ${adminPassword}`);
}

async function connectDb() {
  mongoose.set("strictQuery", true);
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB connected");
  } catch (error) {
    if (!env.allowInMemoryDbFallback) {
      throw error;
    }

    console.warn("Primary MongoDB connection failed. Starting in-memory MongoDB fallback.");
    memoryServer = await MongoMemoryServer.create();
    const memoryUri = memoryServer.getUri("tessuto");
    await mongoose.connect(memoryUri, { serverSelectionTimeoutMS: 10000 });
    console.log("Connected to in-memory MongoDB fallback");
    await seedFallbackData();
  }
}

module.exports = connectDb;
