const express = require("express");

const contactController = require("../controllers/contactController");
const { requireAuth, requireRole } = require("../middlewares/auth");

const router = express.Router();

router.post("/", contactController.submitContactQuery);
router.get("/", requireAuth, requireRole("admin"), contactController.listContactQueries);
router.patch(
  "/:queryId/status",
  requireAuth,
  requireRole("admin"),
  contactController.updateContactQueryStatus
);

module.exports = router;