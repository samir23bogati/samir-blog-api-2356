import mongoose from "mongoose";
import { generateSlug } from "../utils/generateSlug.js";

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    author: {
      type: String,
      default: "Samir Bogati",
      trim: true,
    },
    excerpt: {
      type: String,
      default: "",
      maxlength: 500,
    },
    sectionOne: {
      type: String,
      required: true,
    },
    sectionTwo: {
      type: String,
      default: "",
    },
    category: {
      type: [String],
      required: true,
      enum: [
        "Travel & Trekking",
        "Programming",
        "Technology & Development",
        "Tech News & Insights",
      ],
    },
    image: {
      type: String,
      required: false,
      default: "",
    },
    imageAlt: {
      type: String,
      default: "",
    },
    videoUrl: {
      type: String,
      default: "",
    },
    views: {
      type: Number,
      default: 0,
    },
    metaTitle: {
      type: String,
      default: "",
      maxlength: 70,
    },
    metaDescription: {
      type: String,
      default: "",
      maxlength: 160,
    },
    metaKeywords: {
      type: [String],
      default: [],
    },
    focusKeyword: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

blogSchema.pre("validate", function prepareBlog(next) {
  if (this.title && !this.slug) {
    this.slug = generateSlug(this.title);
  }

  if (!this.metaTitle && this.title) {
    this.metaTitle = this.title.slice(0, 70);
  }

  if (!this.metaDescription) {
    const source = this.excerpt || this.sectionOne || "";
    this.metaDescription = String(source).replace(/\s+/g, " ").trim().slice(0, 160);
  }

  if (!this.excerpt && this.sectionOne) {
    this.excerpt = String(this.sectionOne).replace(/\s+/g, " ").trim().slice(0, 200);
  }

  if (!this.imageAlt && this.title) {
    this.imageAlt = this.title;
  }

  next();
});

export default mongoose.model("Blog", blogSchema);
