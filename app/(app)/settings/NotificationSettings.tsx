"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

// Settings → Notifications. Each switch saves as soon as it's tapped.
export function NotificationSettings() {
  const me = useQuery(api.users.me);
  const save = useMutation(api.users.setNotifications).withOptimisticUpdate((store, args) => {
    // Show the new value instantly; Convex replaces it with the saved one.
    const current = store.getQuery(api.users.me, {});
    if (current) store.setQuery(api.users.me, {}, { ...current, ...args });
  });
  if (!me) return <p className="text-zinc-500" role="status">Loading…</p>;

  return (
    <>
      <Switch
        label="Price-drop alerts"
        hint="Alert me on the Alerts page when something I’m watching gets cheaper."
        checked={me.priceDropAlerts}
        onChange={(on) => save({ priceDropAlerts: on })}
      />
      <Switch
        label="Birthday and holiday reminders"
        hint="Let people I share my wishlist with get a reminder a week before my date."
        checked={me.shareReminders}
        onChange={(on) => save({ shareReminders: on })}
      />
    </>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 accent-rose-600"
      />
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-sm text-zinc-500">{hint}</span>
      </span>
    </label>
  );
}
