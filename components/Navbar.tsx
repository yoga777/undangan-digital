import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "./ThemeToggle";

export const dynamic = "force-dynamic";

export default async function Navbar() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-cream/95 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="flex items-center gap-2 text-sm sm:gap-4">
          <Link href="/#katalog" className="hidden text-stone-600 hover:text-ink dark:text-slate-300 dark:hover:text-white sm:inline">
            Katalog
          </Link>
          <Link href="/#paket" className="hidden text-stone-600 hover:text-ink dark:text-slate-300 dark:hover:text-white sm:inline">
            Paket
          </Link>
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-full border border-gold px-3 py-1.5 font-medium text-gold hover:bg-gold hover:text-white"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="rounded-full bg-ink px-3 py-1.5 font-medium text-white hover:bg-stone-700"
              >
                Dashboard
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="px-2 py-1.5 text-stone-600 hover:text-ink dark:text-slate-300 dark:hover:text-white">
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-gold px-3 py-1.5 font-medium text-white hover:opacity-90"
              >
                Daftar
              </Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
