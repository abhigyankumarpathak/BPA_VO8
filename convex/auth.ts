// Accounts: username + password sign-in with Convex Auth.
// We use usernames for now because the email + password method requires
// sending a validation email, which needs Resend and a domain we own.
// TODO: later — switch to email + password once we have a domain.
import { components, internal } from "./_generated/api";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const {
  signUpWithUsernamePassword,
  signInWithUsernamePassword,
  changePassword,
} = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
  // Convex Auth calls createUser the first time a new account signs in.
}).attachUserCallbacks({ createUser: internal.users.createUser });
