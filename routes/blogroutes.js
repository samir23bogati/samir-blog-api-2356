import express from "express";
import multer from "multer";
import path from "path";
import {
  getBlogs,
  createBlog,
  getBlogById,
  updateBlog,
  deleteBlog,
} from "../controllers/blogController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const imageTypes = /jpeg|jpg|png|gif|webp/;
    const videoTypes = /mp4|webm|ogg|quicktime|x-msvideo|x-matroska/;
    const ext = path.extname(file.originalname).toLowerCase().replace(".", "");
    const mime = file.mimetype.toLowerCase();

    const isImage =
      file.fieldname === "image" &&
      (imageTypes.test(ext) || mime.startsWith("image/"));
    const isVideo =
      file.fieldname === "video" &&
      (videoTypes.test(ext) || mime.startsWith("video/"));

    if (isImage || isVideo) return cb(null, true);
    cb(new Error("Only image (jpeg/png/gif/webp) or video (mp4/webm/ogg) files are allowed"));
  },
});

const mediaUpload = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "video", maxCount: 1 },
]);

router.get("/", getBlogs);
router.get("/:id", getBlogById);
router.post("/", protect, mediaUpload, createBlog);
router.put("/:id", protect, mediaUpload, updateBlog);
router.delete("/:id", protect, deleteBlog);

export default router;
