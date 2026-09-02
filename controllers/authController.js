import Admin from "../models/Admin.js";
import Blog from "../models/Blog.js";
import { signToken } from "../middleware/auth.js";
import { generateSlug, ensureUniqueSlug } from "../utils/generateSlug.js";

const assertSeedSecret = (req, res) => {
  const expected = process.env.SEED_SECRET;
  if (!expected) {
    res.status(503).json({
      message: "SEED_SECRET is not set on the server. Add it in Vercel env vars.",
    });
    return false;
  }

  const provided = req.headers["x-seed-secret"] || req.body?.seedSecret;
  if (provided !== expected) {
    res.status(401).json({ message: "Invalid seed secret" });
    return false;
  }
  return true;
};

/**
 * One-time/bootstrap endpoint for when local DNS can't reach Atlas.
 * POST /api/auth/seed-admin  Header: x-seed-secret: <SEED_SECRET>
 */
export const seedAdminRemote = async (req, res) => {
  try {
    if (!assertSeedSecret(req, res)) return;
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ message: "JWT_SECRET is not set on the server" });
    }

    const username = process.env.ADMIN_USERNAME || "admin";
    const email = (process.env.ADMIN_EMAIL || "admin@samirbogati.com.np").toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "Admin@12345";

    const existing = await Admin.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.json({
        message: "Admin already exists",
        admin: { id: existing._id, username: existing.username, email: existing.email },
      });
    }

    const admin = await Admin.create({ username, email, password, role: "admin" });
    return res.status(201).json({
      message: "Admin created",
      admin: { id: admin._id, username: admin.username, email: admin.email },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Backfill slugs/meta for older posts.
 * POST /api/auth/migrate-slugs  Header: x-seed-secret: <SEED_SECRET>
 */
export const migrateSlugsRemote = async (req, res) => {
  try {
    if (!assertSeedSecret(req, res)) return;

    const blogs = await Blog.find({
      $or: [{ slug: { $exists: false } }, { slug: "" }, { slug: null }],
    });

    const updated = [];
    for (const blog of blogs) {
      const base = generateSlug(blog.title || String(blog._id));
      blog.slug = await ensureUniqueSlug(Blog, base, blog._id);
      if (!blog.metaTitle) blog.metaTitle = (blog.title || "").slice(0, 70);
      if (!blog.metaDescription) {
        blog.metaDescription = String(blog.excerpt || blog.sectionOne || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 160);
      }
      await blog.save();
      updated.push({ id: blog._id, slug: blog.slug });
    }

    return res.json({ message: "Migration complete", count: updated.length, updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select("+password");

    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(admin._id);

    res.json({
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getMe = async (req, res) => {
  res.json({
    admin: {
      id: req.admin._id,
      username: req.admin.username,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
};
