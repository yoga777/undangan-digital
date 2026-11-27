// Helper fetch untuk API admin dari client components.
// Mengembalikan pesan error dari server apa adanya agar bisa ditampilkan
// di UI (bukan window.alert).
export async function adminApi(
  url: string,
  method: string,
  body?: unknown
): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

export function errMsg(data: Record<string, unknown>): string {
  return typeof data.error === "string" ? data.error : "Terjadi kesalahan. Coba lagi.";
}
