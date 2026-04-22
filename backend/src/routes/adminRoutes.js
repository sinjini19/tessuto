const express = require("express");

const adminController = require("../controllers/adminController");
const { requireAuth, requireRole } = require("../middlewares/auth");

const router = express.Router();

router.use(requireAuth, requireRole("admin"));

router.get("/stats", adminController.dashboardStats);
router.get("/sales", adminController.salesOverview);
router.get("/users", adminController.listUsers);
router.get("/orders", adminController.listOrders);
router.get("/products", adminController.listProducts);
router.patch("/orders/:orderId/status", adminController.updateOrderStatus);
router.post("/categories", adminController.createCategory);
router.patch("/inventory", adminController.updateInventory);

module.exports = router;
