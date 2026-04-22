const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tessuto",
  jwtSecret: process.env.JWT_SECRET || "replace-with-strong-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  appOrigin: process.env.APP_ORIGIN || "http://localhost:3000",
  paymentProvider: process.env.PAYMENT_PROVIDER || "mock",
  allowInMemoryDbFallback: process.env.ALLOW_IN_MEMORY_DB_FALLBACK !== "false"
};
