// Server entry point
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import blogRoutes from "./routes/blogroutes.js";
import authRoutes from "./routes/authRoutes.js";
import { getSitemap, getRobots } from "./routes/seoRoutes.js";

dotenv.config();
dotenv.config({ path: ".env.local" });

const app = express();

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://www.samirbogati.com.np",
  "https://samirbogati.com.np",
  "https://blog-backend-final-phi.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));
app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
  res.send("API is running!");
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

app.use((req, res) => {
  console.log(`[FALLBACK] 404 for ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    error: "Not Found",
    message: `No route found for ${req.method} ${req.originalUrl}`,
  });
});

mongoose
  .connect(process.env.MONGO_URL || process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

export default app;
