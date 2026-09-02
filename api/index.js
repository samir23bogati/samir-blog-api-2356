import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import blogRoutes from "../routes/blogroutes.js";
import authRoutes from "../routes/authRoutes.js";
import { getSitemap, getRobots } from "../routes/seoRoutes.js";

dotenv.config();
dotenv.config({ path: ".env.local" });

const app = express();

const allowedOrigins = [
  "https://www.samirbogati.com.np",
  "https://samirbogati.com.np",
  "https://blog-backend-final-phi.vercel.app",
  "http://localhost:3000",
  "http://localhost:3001",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (req, res) => {
  res.send("Blog Backend is Running");
});

app.get("/sitemap.xml", getSitemap);
app.get("/robots.txt", getRobots);

app.use("/api/auth", authRoutes);
app.use("/api/blogs", blogRoutes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err?.message?.includes("Only image")) {
    return res.status(400).json({ message: err.message });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ message: err.message });
  }
  next(err);
});

const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;
  await mongoose.connect(process.env.MONGO_URL || process.env.MONGO_URI);
};

export default async function handler(req, res) {
  try {
    await connectDB();
    return app(req, res);
  } catch (error) {
    console.error("Database connection failed:", error);
    return res.status(500).json({
      error: "Database connection failed",
      details: error.message,
    });
  }
}
