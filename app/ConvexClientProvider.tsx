"use client";

// Connects every page to our Convex backend so components can use
// useQuery / useMutation. It's a Client Component because the connection
// (a live WebSocket) runs in the browser.
import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
if (!convexUrl) {
  // Locally, `npx convex dev` writes this to .env.local. On Render,
  // `npx convex deploy --cmd 'npm run build'` sets it for the build.
  throw new Error(
    "NEXT_PUBLIC_CONVEX_URL is not set. Run `npx convex dev` first.",
  );
}

// One client for the whole app, created once when the module loads.
const convex = new ConvexReactClient(convexUrl);

// TODO: Stage 3 — switch to the Convex Auth provider when accounts go in.
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}
