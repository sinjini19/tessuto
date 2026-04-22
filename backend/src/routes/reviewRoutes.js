const express = require("express");

const reviewController = require("../controllers/reviewController");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.get("/product/:productId", reviewController.listReviewsForProduct);
router.post("/product/:productId", requireAuth, reviewController.upsertReview);

module.exports = router;