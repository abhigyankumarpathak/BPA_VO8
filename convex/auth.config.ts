// Tells our Convex deployment to trust the sign-in tokens Convex Auth creates.
// The deployment signs them with its own key, so there are no secrets to set.
import type { AuthConfig } from "convex/server";
import { convexAuthProvider } from "@convex-dev/auth/server";

export default {
  providers: [convexAuthProvider()],
} satisfies AuthConfig;
