import Blog from "../models/Blog.js";
import { generateSlug, ensureUniqueSlug } from "../utils/generateSlug.js";
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from "../config/cloudinary.js";

const parseCategory = (category) => {
  if (!category) return [];
  if (Array.isArray(category)) return category;
  return String(category)
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
};

const parseKeywords = (keywords) => {
  if (!keywords) return [];
  if (Array.isArray(keywords)) return keywords.map((k) => String(k).trim()).filter(Boolean);
  return String(keywords)
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
};

const fileToDataUrl = (file) => {
  if (!file) return null;
  const b64 = Buffer.from(file.buffer).toString("base64");
  return `data:${file.mimetype};base64,${b64}`;
};

const resolveVideoUrl = async (req) => {
  const videoFile = req.files?.video?.[0];
  if (!videoFile) return req.body.videoUrl;

  if (isCloudinaryConfigured()) {
    const result = await uploadBufferToCloudinary(videoFile.buffer, {
      folder: "portfolio-blogs/videos",
      resourceType: "video",
    });
    return result.secure_url;
  }

  // Fallback for tiny clips only (MongoDB doc limit ~16MB)
  if (videoFile.size > 4 * 1024 * 1024) {
    throw new Error(
      "Video file too large without Cloudinary. Paste a YouTube/Vimeo URL or set CLOUDINARY_* env vars."
    );
  }
  return fileToDataUrl(videoFile);
};

const pickSeoFields = (body) => {
  const data = {};
  if (body.excerpt !== undefined) data.excerpt = body.excerpt;
  if (body.metaTitle !== undefined) data.metaTitle = String(body.metaTitle).slice(0, 70);
  if (body.metaDescription !== undefined) {
    data.metaDescription = String(body.metaDescription).slice(0, 160);
  }
  if (body.focusKeyword !== undefined) data.focusKeyword = body.focusKeyword;
  if (body.imageAlt !== undefined) data.imageAlt = body.imageAlt;
  if (body.videoUrl !== undefined) data.videoUrl = body.videoUrl;
  if (body.metaKeywords !== undefined) data.metaKeywords = parseKeywords(body.metaKeywords);
  return data;
};

// Update a blog
export const updateBlog = async (req, res) => {
  const { title, sectionOne, sectionTwo, category, author, slug } = req.body;
  let updateData = {
    title,
    sectionOne,
    sectionTwo,
    author,
    ...pickSeoFields(req.body),
  };

  if (category) {
    updateData.category = parseCategory(category);
  }

  if (slug || title) {
    const base = generateSlug(slug || title);
    updateData.slug = await ensureUniqueSlug(Blog, base, req.params.id);
  }

  if (req.files?.image?.[0]) {
    updateData.image = fileToDataUrl(req.files.image[0]);
  } else if (req.file?.fieldname === "image") {
    updateData.image = fileToDataUrl(req.file);
  }

  try {
    if (req.files?.video?.[0] || req.body.videoUrl !== undefined) {
      updateData.videoUrl = await resolveVideoUrl(req);
    }

    const updatedBlog = await Blog.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!updatedBlog) return res.status(404).json({ message: "Blog not found" });
    res.status(200).json(updatedBlog);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Delete a blog
export const deleteBlog = async (req, res) => {
  try {
    const deleted = await Blog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Blog not found" });
    res.status(200).json({ message: "Blog deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all blogs with Search, Category, and Pagination
export const getBlogs = async (req, res) => {
  const { page = 1, limit = 9, search, category } = req.query;
  const query = {};

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { excerpt: { $regex: search, $options: "i" } },
      { metaKeywords: { $regex: search, $options: "i" } },
    ];
  }

  if (category) {
    query.category = category;
  }

  try {
    const blogs = await Blog.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const count = await Blog.countDocuments(query);

    res.status(200).json({
      blogs,
      totalPages: Math.ceil(count / Number(limit)) || 1,
      currentPage: Number(page),
      total: count,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create a new blog
export const createBlog = async (req, res) => {
  const { title, sectionOne, sectionTwo, category, author, slug } = req.body;

  let image = "";
  if (req.files?.image?.[0]) {
    image = fileToDataUrl(req.files.image[0]);
  } else if (req.file?.fieldname === "image") {
    image = fileToDataUrl(req.file);
  }

  const categoryArray = parseCategory(category);
  const baseSlug = generateSlug(slug || title);
  const uniqueSlug = await ensureUniqueSlug(Blog, baseSlug);

  try {
    const videoUrl = (await resolveVideoUrl(req)) || "";

    const newBlog = new Blog({
      title,
      slug: uniqueSlug,
      sectionOne,
      sectionTwo: sectionTwo || "",
      category: categoryArray,
      author: author || "Samir Bogati",
      image,
      videoUrl,
      ...pickSeoFields(req.body),
    });
    await newBlog.save();
    res.status(201).json(newBlog);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Get single blog by ID or slug
export const getBlogById = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const filter = isObjectId ? { _id: id } : { slug: id };

    const blog = await Blog.findOneAndUpdate(filter, { $inc: { views: 1 } }, { new: true });

    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.status(200).json(blog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
