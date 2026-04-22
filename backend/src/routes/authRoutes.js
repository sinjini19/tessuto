const express = require("express");
const { body } = require("express-validator");

const authController = require("../controllers/authController");
const { requireAuth } = require("../middlewares/auth");
const validate = require("../middlewares/validate");

const router = express.Router();

router.post(
  "/register",
  [
    body("name").trim().notEmpty(),
    body("email").isEmail(),
    body("password").isLength({ min: 6 })
  ],
  validate,
  authController.register
);

router.post(
  "/login",
  [body("email").isEmail(), body("password").notEmpty()],
  validate,
  authController.login
);

router.post("/password/forgot", [body("email").isEmail()], validate, authController.requestPasswordReset);
router.post(
  "/password/reset",
  [body("token").notEmpty(), body("newPassword").isLength({ min: 6 })],
  validate,
  authController.resetPassword
);

router.get("/me", requireAuth, authController.me);
router.patch("/me", requireAuth, authController.updateProfile);

router.post("/addresses", requireAuth, authController.addAddress);
router.patch("/addresses/:addressId", requireAuth, authController.updateAddress);
router.delete("/addresses/:addressId", requireAuth, authController.deleteAddress);

module.exports = router;