"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }
  return (
    <button onClick={logout} className="px-1.5 py-1.5 text-xs text-stone-500 hover:text-ink min-[480px]:text-[13px] sm:px-3 sm:text-sm">
      Keluar
    </button>
  );
}
