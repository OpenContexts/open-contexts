import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { BLOG_TAG, getPosts } from "@/lib/data/blog";
import { getProblems } from "@/lib/data/problems";
import { SITE } from "@/lib/site";

/**
 * The public pages, for search engines (sitemap.xml, named in robots.ts; submitted in Google Search Console): the
 * site's own pages, every problem and every blog post. Always with the production address, SITE.url.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return entries();
}

/** Cached like the pages it lists: renewed when a problem or post changes, and daily. */
async function entries(): Promise<MetadataRoute.Sitemap> {
  "use cache: remote";
  cacheLife("days");
  cacheTag("problems", BLOG_TAG);

  const [problems, posts] = await Promise.all([getProblems(), getPosts()]);
  const page = (path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${SITE.url}${path}`,
    ...(lastModified && { lastModified }),
    priority,
  });
  const latest = (dates: string[]) => dates.toSorted().at(-1);
  const lastProblemChange = latest(problems.map((p) => p.updated));

  return [
    page("", 1, lastProblemChange),
    page("/problems", 0.9, lastProblemChange),
    page("/agenda", 0.8),
    page("/progress", 0.6, lastProblemChange),
    page("/about", 0.7),
    page("/contribute", 0.6),
    page("/blog", 0.6, latest(posts.map((p) => p.published))),
    ...(problems.some((p) => !p.published) ? [page("/additional-problems", 0.5)] : []),
    page("/legal-notice", 0.1),
    page("/privacy", 0.1),
    ...problems.map((p) => page(`/problems/${p.slug}`, p.published ? 0.8 : 0.5, p.updated)),
    ...posts.map((p) => page(`/blog/${p.slug}`, 0.5, p.published)),
  ];
}
