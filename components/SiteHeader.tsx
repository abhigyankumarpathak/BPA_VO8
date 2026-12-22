import Link from "next/link";

// Header for public pages (landing, sign up, shared wishlists).
export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-10">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className="pressable rounded-full px-4 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900">
            Log in
          </Link>
          <Link href="/signup" className="btn-primary py-2">
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="heading text-xl">
      <span className="text-rose-600">♥</span> Wishly
    </Link>
  );
}
