import { SITE } from "@/lib/constants";

/** Pages for signed-in people only; they carry noindex too, this saves crawl time. */
const PRIVATE = [
  "/admin",
  "/account",
  "/api/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

/**
 * AI assistants' crawlers, welcomed by name so the workshop can be found in
 * ChatGPT, Claude, Perplexity, Gemini and Copilot answers.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
];

/** /robots.txt — everything public is open; the sitemap lists every page. */
export default function robots() {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
