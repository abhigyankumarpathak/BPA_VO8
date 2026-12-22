"use client";

// Connects every page to our Convex backend and to Convex Auth, so components
// can use useQuery / useMutation and know who is signed in. It's a Client
// Component because the connection (a live WebSocket) runs in the browser.
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";
import { api } from "@/convex/_generated/api";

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

// The sign-in session is kept in the browser's localStorage, which works on
// our static site (no server needed).
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexAuthProvider
      client={convex}
      api={{
        refreshSession: api.auth.refreshSession,
        signOut: api.auth.signOut,
        isAuthenticated: api.auth.isAuthenticated,
      }}
    >
      {children}
    </ConvexAuthProvider>
  );
}
