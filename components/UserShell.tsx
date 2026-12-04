"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";
import ThemeToggle from "@/components/ThemeToggle";

const MENU: { href: string; label: string; icon: string; key: string }[] = [
  { href: "/dashboard", label: "Ringkasan", icon: "▦", key: "ringkasan" },
  { href: "/dashboard#undangan-saya", label: "Undangan Saya", icon: "✉", key: "undangan" },
  { href: "/dashboard#transaksi", label: "Transaksi", icon: "⇄", key: "transaksi" },
];

// Halaman editor adalah workspace mandiri (maksimalkan lebar kerja) —
// tidak dibungkus sidebar, sama seperti sebelumnya. Ia punya tautan
// "Kembali ke Dashboard" sendiri di header-nya.
const EDITOR_RE = /^\/dashboard\/invitations\/[^/]+\/edit\/?$/;

function MenuLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [activeKey, setActiveKey] = useState("ringkasan");
  // Item aktif diturunkan dari path + hash. Navigasi hash lewat Link
  // Next memakai pushState (tidak memicu hashchange), jadi state juga
  // diset langsung saat klik dan disinkronkan ulang tiap path berubah
  // serta pada hashchange/popstate (tombol back/forward).
  useEffect(() => {
    const sync = () => {
      if (window.location.pathname.startsWith("/dashboard/invitations")) setActiveKey("undangan");
      else if (window.location.hash === "#transaksi") setActiveKey("transaksi");
      else if (window.location.hash === "#undangan-saya") setActiveKey("undangan");
      else setActiveKey("ringkasan");
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [pathname]);
  return (
    <nav className="space-y-1">
      {MENU.map((m) => {
        const active = m.key === activeKey;
        return (
          <Link
            key={m.href}
            href={m.href}
            onClick={() => {
              setActiveKey(m.key);
              onNavigate?.();
            }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-gold text-white"
                : "text-stone-600 hover:bg-stone-100 hover:text-ink"
            }`}
          >
            <span aria-hidden className="w-5 text-center">{m.icon}</span>
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ userName, onNavigate }: { userName: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-stone-200 px-5 py-5">
        <Logo size={30} textClassName="font-display text-xl text-ink" />
        <p className="mt-2 text-xs uppercase tracking-widest text-stone-400">Dashboard</p>
        <p className="mt-1 truncate text-sm font-medium text-ink">{userName}</p>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <MenuLinks onNavigate={onNavigate} />
      </div>
      <div className="space-y-1 border-t border-stone-200 px-3 py-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-ink"
        >
          <span aria-hidden className="w-5 text-center">⌂</span> Lihat Situs
        </Link>
        <div className="flex items-center justify-between px-3 py-1">
          <span className="text-sm font-medium text-stone-600">Mode Gelap</span>
          <ThemeToggle />
        </div>
        <div className="px-3 py-1">
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}

// Shell area pengguna: sidebar kiri (desktop) / drawer dari hamburger
// (mobile) — cerminan AdminShell, sengaja terpisah dari navbar & footer
// situs publik.
export default function UserShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  if (pathname && EDITOR_RE.test(pathname)) return <>{children}</>;

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-stone-200 bg-white lg:block">
        <SidebarBody userName={userName} />
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <SidebarBody userName={userName} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* Topbar mobile */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu dashboard"
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-lg leading-none text-ink"
          >
            ☰
          </button>
          <Logo size={24} textClassName="font-display text-lg text-ink" />
          <span className="text-xs uppercase tracking-widest text-stone-400">Dashboard</span>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
