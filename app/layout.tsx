import type { Metadata } from "next";
import { ConvexClientProvider } from "./ConvexClientProvider";
import "./globals.css";

export const metadata: Metadata = {
  // Pages set their own title, shown as e.g. "Wishlist · Wishly".
  title: { default: "Wishly", template: "%s · Wishly" },
  description:
    "Product picks that learn what you like, plus a wishlist you can share for gift-giving.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
