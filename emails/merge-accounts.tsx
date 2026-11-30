import { ActionButton } from "./components/action-button";
import { EmailLayout, Paragraph } from "./components/email-layout";

export type MergeAccountsProps = { name: string; signIn: string; url: string };

/** To the address of an existing account, when someone signed in another way asks to add that sign-in to it. */
export default function MergeAccounts({ name, signIn, url }: MergeAccountsProps) {
  return (
    <EmailLayout preview="Combine your OpenContexts accounts">
      <Paragraph>Hello {name},</Paragraph>
      <Paragraph>
        Someone signed in to OpenContexts with {signIn} and asked to add this sign-in to your account. If that was you,
        open the link below in the same browser to combine the two: afterwards you can sign in to your account with{" "}
        {signIn} as well.
      </Paragraph>
      <ActionButton href={url}>Combine accounts</ActionButton>
      <Paragraph muted>The link is valid for one hour. If you did not ask for this, ignore this email: nothing changes.</Paragraph>
    </EmailLayout>
  );
}

// Sample data for the react-email preview server (`pnpm email:dev`).
MergeAccounts.PreviewProps = {
  name: "Ada Lovelace",
  signIn: "ORCID iD 0000-0002-1825-0097",
  url: "http://localhost:3000/account/merge?token=example",
} satisfies MergeAccountsProps;
