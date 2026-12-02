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
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-2 sm:px-4 md:grid md:grid-cols-[1fr_auto_1fr]">
        <span className="shrink-0 justify-self-start max-[479px]:[&_a]:gap-1 max-[479px]:[&_img]:h-auto max-[479px]:[&_img]:w-[22px] max-[479px]:[&_span]:text-[15px] max-[479px]:[&_span]:tracking-normal">
          <Logo />
        </span>
        <nav className="hidden items-center gap-4 justify-self-center text-sm md:flex">
          <Link href="/#katalog" className="text-stone-600 hover:text-gold active:text-gold focus-visible:text-gold dark:text-slate-300 dark:hover:text-gold dark:active:text-gold dark:focus-visible:text-gold">
            Katalog
          </Link>
          <Link href="/#paket" className="text-stone-600 hover:text-gold active:text-gold focus-visible:text-gold dark:text-slate-300 dark:hover:text-gold dark:active:text-gold dark:focus-visible:text-gold">
            Paket Harga
          </Link>
          <Link href="/#testimoni" className="text-stone-600 hover:text-gold active:text-gold focus-visible:text-gold dark:text-slate-300 dark:hover:text-gold dark:active:text-gold dark:focus-visible:text-gold">
            Testimoni
          </Link>
          <Link href="/#faq" className="text-stone-600 hover:text-gold active:text-gold focus-visible:text-gold dark:text-slate-300 dark:hover:text-gold dark:active:text-gold dark:focus-visible:text-gold">
            FAQ
          </Link>
        </nav>
        <div className="flex items-center gap-0.5 justify-self-end text-sm sm:gap-4">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-full border border-gold px-1.5 py-1.5 text-xs font-medium text-gold hover:bg-gold hover:text-white min-[480px]:text-[13px] sm:px-3 sm:text-sm"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="rounded-full bg-ink px-1.5 py-1.5 text-xs font-medium text-white hover:bg-stone-700 min-[480px]:text-[13px] sm:px-3 sm:text-sm"
              >
                Dashboard
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <span className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="rounded-full border border-ink px-1.5 py-1.5 text-xs font-medium text-ink hover:border-gold hover:text-gold hover:bg-white active:border-gold active:text-gold dark:border-slate-300 dark:text-slate-100 dark:hover:border-gold dark:hover:text-gold dark:hover:bg-slate-800 dark:active:border-gold dark:active:text-gold min-[480px]:text-[13px] sm:px-3 sm:text-sm"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-gold px-1.5 py-1.5 text-xs font-medium text-white hover:opacity-90 min-[480px]:text-[13px] sm:px-3 sm:text-sm"
                >
                  Daftar
                </Link>
              </span>
              <span aria-hidden className="mx-0.5 hidden h-6 w-px bg-stone-300 dark:bg-slate-600 sm:block" />
            </>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
