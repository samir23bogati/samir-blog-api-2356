import dotenv from "dotenv";
import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import { generateSlug, ensureUniqueSlug } from "../utils/generateSlug.js";

dotenv.config();
dotenv.config({ path: ".env.local" });

const migrate = async () => {
  await mongoose.connect(process.env.MONGO_URL || process.env.MONGO_URI);
  const blogs = await Blog.find({ $or: [{ slug: { $exists: false } }, { slug: "" }, { slug: null }] });
  console.log(`Found ${blogs.length} blogs without slug`);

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
    console.log(`  ${blog._id} -> ${blog.slug}`);
  }

  console.log("Done");
  process.exit(0);
};

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
