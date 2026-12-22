import type { Metadata } from "next";
import { ApprovalButtons } from "./ApprovalButtons";

export const metadata: Metadata = { title: "Parent approval" };

// The page a parent lands on from the approval email.
// TODO: Stage 3 — the email link will carry a secret token
// (parentApprovals.token) that identifies the request.
export default function ParentApproval() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
      <div>
        <h1 className="heading text-3xl">Approve your teen&rsquo;s account</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          <strong className="text-foreground">Alex</strong> (age 15) wants to join
          Wishly. Their account stays locked until you decide.
        </p>
      </div>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-zinc-600 dark:text-zinc-400">
        <li>Wishly recommends products and keeps a wishlist for gift ideas.</li>
        <li>Wishlists are private unless your teen shares the link.</li>
        <li>We never sell personal data. Brands only see totals.</li>
        <li>Wishly doesn&rsquo;t sell anything itself. &ldquo;Buy&rdquo; opens the store&rsquo;s own website.</li>
      </ul>
      <ApprovalButtons />
    </div>
  );
}
