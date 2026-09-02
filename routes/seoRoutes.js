import Blog from "../models/Blog.js";

const escapeXml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const generateSitemap = async (siteUrl) => {
  const base = (siteUrl || process.env.SITE_URL || "https://samirbogati.com.np").replace(
    /\/$/,
    ""
  );

  const staticPages = [
    { loc: "/#/", priority: "1.0", changefreq: "weekly" },
    { loc: "/#/blogs", priority: "0.9", changefreq: "daily" },
  ];

  const blogs = await Blog.find()
    .select("slug _id updatedAt createdAt")
    .sort({ createdAt: -1 })
    .lean();

  const urls = [
    ...staticPages.map(
      (p) => `
  <url>
    <loc>${escapeXml(base + p.loc)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    ),
    ...blogs.map((blog) => {
      const lastmod = (blog.updatedAt || blog.createdAt || new Date())
        .toISOString()
        .split("T")[0];
      const path = blog.slug ? `/#/blogs/${blog.slug}` : `/#/blogs/${blog._id}`;
      return `
  <url>
    <loc>${escapeXml(`${base}${path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
};

export const getSitemap = async (req, res) => {
  try {
    const xml = await generateSitemap(process.env.SITE_URL);
    res.set("Content-Type", "application/xml");
    res.send(xml);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getRobots = (req, res) => {
  const siteUrl = (process.env.SITE_URL || "https://samirbogati.com.np").replace(/\/$/, "");
  res.type("text/plain").send(
    `User-agent: *
Allow: /
Disallow: /#/admin
Disallow: /#/admin/

Sitemap: ${siteUrl}/sitemap.xml
`
  );
};
