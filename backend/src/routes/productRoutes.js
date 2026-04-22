const express = require("express");

const productController = require("../controllers/productController");
const { requireAuth, requireRole } = require("../middlewares/auth");

const router = express.Router();

router.get("/categories", productController.listCategories);
router.get("/", productController.listProducts);
router.get("/:idOrSlug", productController.getProduct);

router.post("/", requireAuth, requireRole("admin"), productController.createProduct);
router.patch("/:productId", requireAuth, requireRole("admin"), productController.updateProduct);
router.patch(
  "/:productId/status",
  requireAuth,
  requireRole("admin"),
  productController.setProductStatus
);
router.delete("/:productId", requireAuth, requireRole("admin"), productController.deleteProduct);

module.exports = router;