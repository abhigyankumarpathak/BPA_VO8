// Convex components this app uses. Each one keeps its own tables, separate
// from ours in schema.ts.
import { defineApp } from "convex/server";
import auth from "@convex-dev/auth/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";

const app = defineApp();

app.use(auth); // sessions and sign-in tokens
app.use(authPassword); // hashed passwords (never stored in plain text)
app.use(authUsername); // which username belongs to which user

// TODO: later — email (Resend + our own domain) for parent-approval emails.
export default app;
