"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Di halaman publik undangan (/invitation/*), chrome platform (navbar +
// footer) disembunyikan dan tema dipaksa terang: tamu harus melihat
// undangan mempelai apa adanya, sesuai warna template yang dipilih.
export default function SiteChrome({
  navbar,
  footer,
  children,
}: {
  navbar: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isInvitation = pathname?.startsWith("/invitation/") ?? false;
  // Area admin & dashboard pengguna punya layout sidebar sendiri —
  // chrome publik disembunyikan.
  const isAdmin = pathname?.startsWith("/admin") ?? false;
  const isDashboard = pathname?.startsWith("/dashboard") ?? false;

  useEffect(() => {
    const root = document.documentElement;
    if (isInvitation) {
      root.classList.remove("dark");
    } else {
      try {
        if (localStorage.getItem("undangan-theme") === "dark") root.classList.add("dark");
      } catch {
        /* abaikan */
      }
    }
  }, [isInvitation]);

  if (isInvitation || isAdmin || isDashboard) return <>{children}</>;
  return (
    <>
      {navbar}
      {children}
      {footer}
    </>
  );
}
