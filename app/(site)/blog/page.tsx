import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { PostList } from "@/components/blog/post-list";
import { Section } from "@/components/explainers/section";
import { Tiles } from "@/components/explainers/tiles";
import { ButtonLink, PageTitle } from "@/components/ui";
import { BLOG_TAG, getPosts } from "@/lib/data/blog";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description: `Informal posts on the problems of ${SITE.name} and on generalized contextuality, written by the community.`,
};

/** What a post can be about. */
const IDEAS = [
  { icon: "◎", title: "An overview...", text: "...of a problem, of a goal, or of a line of work" },
  { icon: "∴", title: "An opinion...", text: "...about AI, or about the future of research" },
  { icon: "→", title: "Open directions...", text: "...for future questions or broader programs" },
  { icon: "¶", title: "A report...", text: "...from a meeting, a workshop, or a talk" },
];

/** Cached until a post is published or taken down, or a comment on one is approved. */
export default async function BlogPage() {
  "use cache: remote";
  cacheLife("max");
  cacheTag(BLOG_TAG);

  const posts = await getPosts();

  return (
    <>
      <PageTitle>Blog</PageTitle>
      <p className="mx-auto mb-8 max-w-140 text-center text-ink-muted">
        Informal writing on the problems and on generalized contextuality, by the community.
      </p>
      <PostList posts={posts} featured="Latest post" empty="No posts yet. Be the first to write one." />

      {/* The list ends in a rule of its own, so this section does without its top rule. */}
      <Section title="Write a post" intro="Anyone signed in can write one! Blog posts can tell things such as:" className="mt-12 border-t-0 pt-0">
        <Tiles items={IDEAS} columns={4} />
        <p className="mt-7 text-center">
          <ButtonLink href="/blog/new">Write a post</ButtonLink>
        </p>
      </Section>
    </>
  );
}