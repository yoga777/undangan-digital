"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";

const MENU: { href: string; label: string; icon: string }[] = [
  { href: "/admin", label: "Ringkasan", icon: "▦" },
  { href: "/admin/invitations", label: "Undangan", icon: "✉" },
  { href: "/admin/orders", label: "Transaksi", icon: "⇄" },
  { href: "/admin/users", label: "Pengguna", icon: "◉" },
  { href: "/admin/templates", label: "Template", icon: "❖" },
  { href: "/admin/packages", label: "Paket", icon: "⬢" },
  { href: "/admin/categories", label: "Kategori", icon: "☰" },
  { href: "/admin/logs", label: "Log Aktivitas", icon: "≡" },
];

function MenuLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {MENU.map((m) => {
        const active =
          m.href === "/admin" ? pathname === "/admin" : pathname?.startsWith(m.href);
        return (
          <Link
            key={m.href}
            href={m.href}
            onClick={onNavigate}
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

function SidebarBody({ adminName, onNavigate }: { adminName: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-stone-200 px-5 py-5">
        <Logo size={30} textClassName="font-display text-xl text-ink" />
        <p className="mt-2 text-xs uppercase tracking-widest text-stone-400">Panel Admin</p>
        <p className="mt-1 truncate text-sm font-medium text-ink">{adminName}</p>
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
        <div className="px-3 py-1">
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}

// Shell area admin: sidebar kiri (desktop) / drawer dari hamburger (mobile).
// Sengaja terpisah total dari navbar & footer situs publik.
export default function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-cream">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-stone-200 bg-white lg:block">
        <SidebarBody adminName={adminName} />
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <SidebarBody adminName={adminName} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* Topbar mobile */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu admin"
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-lg leading-none text-ink"
          >
            ☰
          </button>
          <Logo size={24} textClassName="font-display text-lg text-ink" />
          <span className="text-xs uppercase tracking-widest text-stone-400">Admin</span>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
