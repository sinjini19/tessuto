const express = require("express");

const couponController = require("../controllers/couponController");
const { requireAuth, requireRole } = require("../middlewares/auth");

const router = express.Router();

router.post("/validate", couponController.validateCouponForAmount);
router.get("/", requireAuth, requireRole("admin"), couponController.listCoupons);
router.post("/", requireAuth, requireRole("admin"), couponController.createCoupon);
router.patch("/:couponId", requireAuth, requireRole("admin"), couponController.updateCoupon);

module.exports = router;