import { getServices, getSite } from "@/lib/api/content";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { BRAND_PAGES } from "@/lib/brand-pages";
import { companyFacts } from "@/lib/company-facts";
import { SITE } from "@/lib/constants";

/**
 * /llms.txt — a plain summary of the workshop for AI assistants (llmstxt.org).
 * Built from the same business details and services as the website.
 */
export async function GET() {
  const [site, services] = await Promise.all([getSite(), getServices()]);
  const hours = (site.openingHours ?? []).map((row) => `${row.days}: ${row.time}`).join("; ");
  const phones = (site.phones ?? []).map((phone) => `${phone.display} (${phone.label})`).join(", ");

  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} (জায়মা মোটরস) is a multi-brand car service and repair workshop in Vatara, Dhaka, Bangladesh, open since ${SITE.since}. It is an authorized Shell Helix lubricants dealer.`,
    "",
    "## Company facts",
    "",
    ...companyFacts(site, services).map((fact) => `- ${fact.label}: ${fact.value}`),
    "",
    "## Contact",
    "",
    `- Address: ${site.address}`,
    `- Phone: ${phones}`,
    `- WhatsApp: ${site.whatsapp}`,
    `- Email: ${site.email}`,
    hours && `- Opening hours: ${hours}`,
    `- Map: ${site.mapsUrl}`,
    `- Google reviews: ${SITE.googleReviewsUrl}`,
    `- Book a service: ${SITE.url}/#appointment`,
    "",
    "## Official profiles",
    "",
    ...[...new Set([...Object.values(site.social ?? {}), ...SITE.officialProfiles])]
      .filter(Boolean)
      .map((url) => `- ${url}`),
    "",
    "## Services",
    "",
    ...services.map((service) => `- [${service.name}](${SITE.url}/services/${service.slug}): ${service.text}`),
    "",
    "## Car brands",
    "",
    ...BRAND_PAGES.map(
      (brand) =>
        `- [${brand.name} service & repair](${SITE.url}/brands/${brand.slug}): ${brand.models.flatMap((group) => group.items).join(", ")}`,
    ),
    "",
    "## Pages",
    "",
    `- [About](${SITE.url}/about): history, team and workshop equipment`,
    `- [Reviews](${SITE.url}/reviews): customer reviews from Google`,
    `- [Gallery](${SITE.url}/gallery): photos of the workshop and finished work`,
    `- [Contact](${SITE.url}/contact): address, map and phone numbers`,
    "",
    "## Car care articles",
    "",
    ...BLOG_POSTS.map((post) => `- [${post.title}](${SITE.url}/blog/${post.slug}): ${post.excerpt}`),
    "",
  ].filter((line) => typeof line === "string");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
