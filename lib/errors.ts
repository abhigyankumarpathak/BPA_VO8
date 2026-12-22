import { ConvexError } from "convex/values";

// Our Convex functions throw ConvexError("message for the user"). Show that
// message; for anything unexpected, show a generic one and log the details.
export function errorMessage(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") {
    return error.data;
  }
  console.error(error);
  return "Something went wrong. Please try again.";
}
