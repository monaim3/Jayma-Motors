import { getServices } from "@/lib/api/content";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { BRAND_PAGES } from "@/lib/brand-pages";
import { SITE } from "@/lib/constants";

const PAGES = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/services", changeFrequency: "weekly", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/reviews", changeFrequency: "weekly", priority: 0.7 },
  { path: "/gallery", changeFrequency: "monthly", priority: 0.6 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.6 },
  { path: "/catalog", changeFrequency: "yearly", priority: 0.5 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
];

/**
 * /sitemap.xml — every public page for Google and Bing. Services come from
 * the admin panel, so a new service appears here once the content cache refreshes.
 */
export default async function sitemap() {
  const services = await getServices();

  return [
    ...PAGES.map(({ path, ...rest }) => ({ url: `${SITE.url}${path}`, ...rest })),
    ...services.map((service) => ({
      url: `${SITE.url}/services/${service.slug}`,
      changeFrequency: "monthly",
      priority: 0.9,
    })),
    ...BRAND_PAGES.map((brand) => ({
      url: `${SITE.url}/brands/${brand.slug}`,
      changeFrequency: "monthly",
      priority: 0.8,
    })),
    ...BLOG_POSTS.map((post) => ({
      url: `${SITE.url}/blog/${post.slug}`,
      lastModified: post.date,
      changeFrequency: "yearly",
      priority: 0.5,
    })),
  ];
}
