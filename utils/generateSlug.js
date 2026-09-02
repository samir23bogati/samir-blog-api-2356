export const generateSlug = (text = "") =>
  String(text)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

export const ensureUniqueSlug = async (Blog, baseSlug, excludeId = null) => {
  let slug = baseSlug || "post";
  let suffix = 0;

  while (true) {
    const candidate = suffix === 0 ? slug : `${slug}-${suffix}`;
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Blog.findOne(query).select("_id").lean();
    if (!exists) return candidate;
    suffix += 1;
  }
};
