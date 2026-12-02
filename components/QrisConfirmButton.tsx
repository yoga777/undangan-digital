"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
import { formatRupiah } from "@/lib/format";

// Tombol "Saya Sudah Bayar" untuk mode QRIS manual. Alurnya:
//   1. pembeli WAJIB memilih foto bukti transfer (tangkapan layar) —
//      gambar diperkecil di browser (maks 1000px, JPEG ~0.8) menjadi
//      data URL sebelum dikirim, dan tombol konfirmasi tetap nonaktif
//      sampai ada gambar yang lolos validasi;
//   2. modal konfirmasi kustom proyek (bukan window.confirm);
//   3. POST confirm-payment menyimpan bukti + menandai order
//      "awaiting_confirmation". Undangan TIDAK aktif di sini — admin yang
//      mengaktifkan lewat "Tandai Lunas" setelah memeriksa bukti/mutasi.
const MAX_PROOF_DATA_URL = 450 * 1024; // ~450KB untuk string data URL hasil perkecil

export default function QrisConfirmButton({
  orderId,
  amount,
  orderNumber,
}: {
  orderId: string;
  amount: number;
  orderNumber: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function processFile(file: File) {
    setFileError("");
    setProof(null);
    if (!file.type.startsWith("image/")) {
      setFileError("Berkas harus berupa gambar (foto/tangkapan layar bukti transfer).");
      return;
    }
    setProcessing(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setProcessing(false);
      setFileError("Gagal membaca berkas gambar. Coba pilih gambar lain.");
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setProcessing(false);
        setFileError("Gambar tidak bisa dibaca. Coba pilih gambar lain.");
      };
      img.onload = () => {
        const longest = Math.max(img.width, img.height);
        const scale = longest > 1000 ? 1000 / longest : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setProcessing(false);
          setFileError("Browser tidak mendukung pemrosesan gambar. Coba browser lain.");
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        setProcessing(false);
        if (dataUrl.length > MAX_PROOF_DATA_URL) {
          setFileError("Ukuran bukti masih terlalu besar setelah diperkecil. Gunakan tangkapan layar yang lebih sederhana.");
          return;
        }
        setProof(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function confirmPaid() {
    if (!proof) return;
    const ok = await confirm({
      title: "Sudah transfer via QRIS?",
      message:
        `Pastikan Anda sudah mentransfer PERSIS ${formatRupiah(amount)} untuk invoice ${orderNumber} ` +
        "dan bukti yang diunggah adalah tangkapan layar transfer tersebut. " +
        "Setelah ini, pembayaran Anda menunggu pemeriksaan admin sebelum undangan diaktifkan.",
      confirmLabel: "Ya, Saya Sudah Bayar",
    });
    if (!ok) return;
    setLoading(true);
    setError("");
    const res = await fetch(`/api/orders/${orderId}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proofImage: proof }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Konfirmasi pembayaran gagal.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
        <label htmlFor={`proof-${orderId}`} className="block text-sm font-medium text-stone-700">
          Upload bukti transfer <span className="text-red-600">(wajib)</span>
        </label>
        <input
          ref={fileRef}
          id={`proof-${orderId}`}
          type="file"
          accept="image/*"
          className="mt-2 block w-full text-sm text-stone-600 file:mr-3 file:rounded-full file:border file:border-stone-300 file:bg-white file:px-4 file:py-2 file:text-sm file:font-medium file:text-stone-700 hover:file:bg-stone-100"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f);
          }}
        />
        {processing && <p className="mt-2 text-xs text-stone-500">Memproses gambar…</p>}
        {proof && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={proof}
            alt="Pratinjau bukti transfer"
            className="mt-3 max-h-48 rounded-lg border border-stone-200 bg-white object-contain"
          />
        )}
        {fileError && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fileError}</p>}
      </div>
      <button
        onClick={confirmPaid}
        disabled={loading || processing || !proof}
        className="mt-4 w-full rounded-full bg-gold py-3.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Memproses..." : "Saya Sudah Bayar"}
      </button>
      {!proof && !fileError && (
        <p className="mt-2 text-center text-xs text-stone-400">
          Tombol aktif setelah bukti transfer dipilih.
        </p>
      )}
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
