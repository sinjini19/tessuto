require("dotenv").config();
const mongoose = require("mongoose");

const Category = require("../src/models/Category");
const Product = require("../src/models/Product");

async function ensureCategory(name, slug) {
  let category = await Category.findOne({ slug });
  if (!category) {
    category = await Category.create({ name, slug });
  }
  return category;
}

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in .env");
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  const women = await ensureCategory("Women", "women");
  const occasion = await ensureCategory("Occasion", "occasion");

  const products = [
    {
      name: "Ivory Drape Gown",
      slug: "ivory-drape-gown",
      description: "Fluid evening silhouette inspired by modern Indian couture.",
      category: women._id,
      basePrice: 8999,
      discountPrice: 7499,
      featured: true,
      media: [
        {
          type: "video",
          url: "https://tessuto.in/cdn/shop/videos/c/vp/04440555c9c04419a503147c6c723ce4/04440555c9c04419a503147c6c723ce4.HD-1080p-7.2Mbps-41338711.mp4?v=0",
          alt: "Ivory drape gown"
        },
        {
          type: "image",
          url: "https://tessuto.in/cdn/shop/files/2_e5a58333-6e1f-4632-b132-47a8864dee34.png?v=1737748950&width=1100",
          alt: "Ivory drape gown image"
        }
      ],
      images: ["https://tessuto.in/cdn/shop/files/2_e5a58333-6e1f-4632-b132-47a8864dee34.png?v=1737748950&width=1100"],
      variants: [
        { size: "S", color: "Ivory", stock: 8, sku: "IDG-S-IV" },
        { size: "M", color: "Ivory", stock: 10, sku: "IDG-M-IV" }
      ]
    },
    {
      name: "Noir Evening Co-ord",
      slug: "noir-evening-coord",
      description: "Structured co-ord set for cocktail and occasion evenings.",
      category: occasion._id,
      basePrice: 6999,
      discountPrice: 5999,
      featured: true,
      media: [
        {
          type: "image",
          url: "https://tessuto.in/cdn/shop/files/Best_Selling_Products.png?v=1737749288&width=1100",
          alt: "Noir evening co-ord"
        }
      ],
      images: ["https://tessuto.in/cdn/shop/files/Best_Selling_Products.png?v=1737749288&width=1100"],
      variants: [
        { size: "S", color: "Black", stock: 12, sku: "NEC-S-BK" },
        { size: "M", color: "Black", stock: 14, sku: "NEC-M-BK" }
      ]
    }
  ];

  for (const payload of products) {
    const exists = await Product.findOne({ slug: payload.slug });
    if (!exists) {
      await Product.create(payload);
    }
  }

  await mongoose.disconnect();
  console.log("Demo categories and products seeded");
}

run().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});