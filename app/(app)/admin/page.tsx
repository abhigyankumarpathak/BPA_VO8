import type { Metadata } from "next";
import { AccountGate } from "@/components/AccountGate";
import { AdminDashboard } from "./AdminDashboard";

export const metadata: Metadata = { title: "Admin" };

// Where the Wishly team manages paid listings and sees revenue totals.
// Only admins (users.isAdmin, set in the Convex dashboard) can open it, and
// every function behind it (convex/admin.ts) checks that again.
export default function Admin() {
  return (
    <AccountGate adminOnly>
      <AdminDashboard />
    </AccountGate>
  );
}
