require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../src/models/User");

async function run() {
  const email = (process.argv[2] || "admin@tessuto.local").toLowerCase();
  const password = process.argv[3] || "Admin@12345";
  const name = process.argv[4] || "Tessuto Admin";

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in .env");
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name,
      email,
      password,
      role: "admin"
    });
    console.log(`Admin user created: ${email}`);
  } else {
    user.role = "admin";
    user.name = name;
    if (password) {
      user.password = password;
    }
    await user.save();
    console.log(`User promoted/updated as admin: ${email}`);
  }

  await mongoose.disconnect();
  console.log("Done");
}

run().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});