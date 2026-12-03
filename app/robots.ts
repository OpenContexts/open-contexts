import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/**
 * Keeps well-behaved crawlers on the public pages, which come from the cache: away from the pages behind a sign-in,
 * the forms, and the API. The problems' Markdown and JSON versions stay open, for programs and AI agents.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/account",
        "/me",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/reset-password",
        "/blog/new",
        "/contribute/new-problem",
        "/problems/*/contribute",
      ],
    },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
