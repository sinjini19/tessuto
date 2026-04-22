const ContactQuery = require("../models/ContactQuery");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

const submitContactQuery = asyncHandler(async (req, res) => {
  const query = await ContactQuery.create(req.body);
  res.status(201).json({ message: "Support request submitted", query });
});

const listContactQueries = asyncHandler(async (req, res) => {
  const queries = await ContactQuery.find({}).sort({ createdAt: -1 });
  res.json({ queries });
});

const updateContactQueryStatus = asyncHandler(async (req, res) => {
  const { queryId } = req.params;
  const { status } = req.body;

  const query = await ContactQuery.findById(queryId);
  if (!query) {
    throw new ApiError(404, "Support query not found");
  }

  query.status = status;
  await query.save();

  res.json({ message: "Support query updated", query });
});

module.exports = {
  submitContactQuery,
  listContactQueries,
  updateContactQueryStatus
};