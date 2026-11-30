// The parts of a problem page that users add to: contributions (see contribution-cards.tsx) and the discussion.
// They render data passed in by ProblemContent, which caches them; only CommentBox reads the session.
import Link from "next/link";
import type { ReactNode } from "react";
import type { CitableReferences } from "@/components/markdown/markdown";
import { CommentThread } from "@/components/problems/comment-thread";
import { ContributionItem } from "@/components/problems/contribution-cards";
import { CommentForm } from "@/components/submissions/comment-form";
import { type CommentTarget, discussionPage } from "@/components/submissions/comment-target";
import { ButtonLink, ExpandableList, PartTitle } from "@/components/ui";
import { completeProfileHref } from "@/lib/auth/profile-rules";
import { getCurrentUser } from "@/lib/auth/session";
import type { ApprovedContribution as Contribution, Comment } from "@/lib/data/community";
import { plural } from "@/lib/format";

/**
 * How much of the list the problem page shows: the newest contributions until it has shown this many results,
 * with the references suggested in between; never more than PREVIEW_ITEMS. All are on the contributions page.
 */
const PREVIEW_RESULTS = 4;
const PREVIEW_ITEMS = 7;

/** The newest contributions, as many as the problem page shows (see PREVIEW_RESULTS). */
function preview(items: Contribution[]): Contribution[] {
  const shown: Contribution[] = [];
  let results = 0;
  for (const c of items) {
    if (results === PREVIEW_RESULTS || shown.length === PREVIEW_ITEMS) break;
    shown.push(c);
    if (c.kind !== "reference") results++;
  }
  return shown;
}

/**
 * The newest contributions in one list: results as cards, with their votes and comments, and the references
 * suggested in between as slim ones; then the way to all of them (/problems/<slug>/contributions).
 * `references`: the problem's, which the texts cite with \cite{key}.
 */
export function ContributionsSection({ items, references, slug }: { items: Contribution[]; references: CitableReferences; slug: string }) {
  return (
    <>
      <PartTitle>Contributions</PartTitle>
      {items.length ? (
        <>
          <ol className="space-y-4">
            {preview(items).map((c) => (
              <ContributionItem key={c.id} item={c} references={references} />
            ))}
          </ol>
          <p className="mt-5 text-right">
            <ButtonLink href={`/problems/${slug}/contributions`} variant="quiet" size="sm">
              All {plural(items.length, "contribution")} →
            </ButtonLink>
          </p>
        </>
      ) : (
        <p className="text-ink-muted">No contributions recorded yet.</p>
      )}
    </>
  );
}

/**
 * The comment box first (`commentBox`, rendered per visitor), then the comments, newest first, each with its
 * replies below it, oldest first, and a button to reply (CommentThread). They cite the `references` of the problem or blog post
 * they are `on`; `empty` is shown while there are none.
 */
export function DiscussionSection({
  on,
  comments,
  commentBox,
  references,
  empty = "No comments yet. Questions about the statement and informal remarks are welcome here.",
}: {
  on: CommentTarget;
  comments: Comment[];
  commentBox: ReactNode;
  references: CitableReferences;
  empty?: string;
}) {
  const threads = comments.filter((c) => !c.parentId);
  // A reply whose comment was taken down again goes with it.
  const replies = Map.groupBy(comments.toReversed().filter((c) => c.parentId), (c) => c.parentId);
  return (
    <>
      <PartTitle id="discussion">
        Discussion
      </PartTitle>
      {commentBox}
      {threads.length ? (
        <ExpandableList limit={10} noun={["older comment", "older comments"]} className="mt-6 border-b border-rule">
          {threads.map((c) => (
            <CommentThread key={c.id} comment={c} replies={replies.get(c.id) ?? []} on={on} references={references} className="border-t border-rule py-4" />
          ))}
        </ExpandableList>
      ) : (
        <p className="mt-5 text-ink-muted">{empty}</p>
      )}
    </>
  );
}

/** The comment form for a problem or blog post, or a link to sign in or to complete the account. Reads the session. */
export async function CommentBox({ on, references }: { on: CommentTarget; references: CitableReferences }) {
  const user = await getCurrentUser();
  if (user?.complete) return <CommentForm on={on} references={references} />;
  return <SignInToComment page={`${discussionPage(on)}#discussion`} incomplete={!!user} />;
}

function SignInToComment({ page, incomplete }: { page: string; incomplete: boolean }) {
  return (
    <p className="text-[0.95rem]">
      <Link href={incomplete ? completeProfileHref(page) : `/sign-in?next=${encodeURIComponent(page)}`} className="text-brand hover:underline">
        {incomplete ? "Complete your account" : "Sign in"}
      </Link>{" "}
      to join the discussion.
    </p>
  );
}
