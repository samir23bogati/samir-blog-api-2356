import dotenv from "dotenv";
import mongoose from "mongoose";
import Admin from "../models/Admin.js";

dotenv.config();
dotenv.config({ path: ".env.local" });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL || process.env.MONGO_URI);

    const username = process.env.ADMIN_USERNAME || "admin";
    const email = (process.env.ADMIN_EMAIL || "admin@samirbogati.com.np").toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "Admin@12345";

    const existing = await Admin.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      console.log("Admin already exists:", existing.email);
      process.exit(0);
    }

    const admin = await Admin.create({ username, email, password, role: "admin" });
    console.log("Admin created successfully");
    console.log(`  username: ${admin.username}`);
    console.log(`  email:    ${admin.email}`);
    console.log("  password: (from ADMIN_PASSWORD / default Admin@12345)");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  }
};

seedAdmin();
