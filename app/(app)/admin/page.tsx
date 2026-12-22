import type { Metadata } from "next";
import { AccountGate } from "@/components/AccountGate";
import { ADMIN_LOCAL_PICKS, ADMIN_SPONSORED } from "@/lib/placeholder-data";

export const metadata: Metadata = { title: "Admin" };

// Where the Wishly team manages paid listings.
// Only admins (users.isAdmin, set in the Convex dashboard) can open it.
// TODO: Stage 8 — read/write localPicks and sponsoredListings in Convex, with
// the same admin check inside those functions.
export default function Admin() {
  return (
    <AccountGate adminOnly>
      <div className="flex flex-col gap-10">
        <div>
          <h1 className="heading text-3xl">Admin</h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Paid listings. Numbers are totals only: brands and shops never see
            who viewed or clicked.
          </p>
        </div>

        <ListingTable
          title="Local Picks"
          columns={["Shop", "Product", "Status", "Views", "Clicks"]}
          rows={ADMIN_LOCAL_PICKS.map((r) => [r.shopName, r.product, r.status, r.impressions, r.clicks])}
        />
        <ListingTable
          title="Sponsored"
          columns={["Brand", "Product", "Targets", "Status", "Views", "Clicks"]}
          rows={ADMIN_SPONSORED.map((r) => [r.brandName, r.product, r.targetTags.join(", "), r.status, r.impressions, r.clicks])}
        />
      </div>
    </AccountGate>
  );
}

function ListingTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="heading text-xl">{title}</h2>
        <button type="button" disabled title="Coming in Stage 8" className="btn-secondary py-2 text-sm">
          + Add listing
        </button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-500 dark:bg-zinc-900">
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col" className="px-4 py-2.5 font-medium">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className="whitespace-nowrap px-4 py-2.5">
                    {typeof cell === "number" ? cell.toLocaleString("en-US") : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
