"use client";

import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmProvider";

export default function LogoutButton() {
  const router = useRouter();
  const confirm = useConfirm();
  async function logout() {
    const ok = await confirm({
      title: "Keluar dari akun?",
      message: "Anda akan keluar dari sesi ini dan kembali ke halaman utama.",
      confirmLabel: "Ya, Keluar",
    });
    if (!ok) return;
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
