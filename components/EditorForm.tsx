"use client";

import { useState } from "react";
import type { Invitation, InvitationTemplate } from "@/lib/types";

const inputCls = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";
const labelCls = "mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 mt-10 font-display text-2xl first:mt-0">{children}</h2>;
}

export default function EditorForm({
  invitation,
  template,
}: {
  invitation: Invitation;
  template: InvitationTemplate;
}) {
  const [name, setName] = useState(invitation.name);
  const [content, setContent] = useState(invitation.content);
  const [design, setDesign] = useState(invitation.design);
  const [pin, setPin] = useState(invitation.pin ?? "");
  const [thankYouEnabled, setThankYouEnabled] = useState(invitation.thankYouEnabled ?? false);
  const [thankYouMessage, setThankYouMessage] = useState(invitation.thankYouMessage ?? "");
  const [thankYouPhoto, setThankYouPhoto] = useState(invitation.thankYouPhoto ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const set = (key: keyof typeof content, value: unknown) =>
    setContent((prev) => ({ ...prev, [key]: value }));

  async function save() {
    setSaving(true);
    setMessage("");
    setError("");
    const res = await fetch(`/api/invitations/${invitation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        content,
        design,
        pin: pin.trim(),
        thankYouEnabled,
        thankYouMessage,
        thankYouPhoto,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal menyimpan.");
      return;
    }
    setMessage("Perubahan tersimpan sebagai draft. Gunakan Preview untuk melihat hasil, lalu Publikasikan dari Dashboard.");
  }

  return (
    <div>
      {message && <p className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <SectionTitle>Umum</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama Undangan (internal)">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Slug / URL Publik">
          <input className={inputCls} value={`/invitation/${invitation.slug}`} disabled />
        </Field>
      </div>
      <Field label="Kata Pengantar">
        <textarea className={inputCls} rows={3} value={content.openingText} onChange={(e) => set("openingText", e.target.value)} />
      </Field>

      <SectionTitle>Mempelai Pria</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama Lengkap"><input className={inputCls} value={content.groomName} onChange={(e) => set("groomName", e.target.value)} /></Field>
        <Field label="Nama Panggilan"><input className={inputCls} value={content.groomNickname} onChange={(e) => set("groomNickname", e.target.value)} /></Field>
        <Field label="Nama Ayah"><input className={inputCls} value={content.groomFather} onChange={(e) => set("groomFather", e.target.value)} /></Field>
        <Field label="Nama Ibu"><input className={inputCls} value={content.groomMother} onChange={(e) => set("groomMother", e.target.value)} /></Field>
        <Field label="URL Foto"><input className={inputCls} value={content.groomPhoto} onChange={(e) => set("groomPhoto", e.target.value)} placeholder="https://..." /></Field>
      </div>

      <SectionTitle>Mempelai Wanita</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama Lengkap"><input className={inputCls} value={content.brideName} onChange={(e) => set("brideName", e.target.value)} /></Field>
        <Field label="Nama Panggilan"><input className={inputCls} value={content.brideNickname} onChange={(e) => set("brideNickname", e.target.value)} /></Field>
        <Field label="Nama Ayah"><input className={inputCls} value={content.brideFather} onChange={(e) => set("brideFather", e.target.value)} /></Field>
        <Field label="Nama Ibu"><input className={inputCls} value={content.brideMother} onChange={(e) => set("brideMother", e.target.value)} /></Field>
        <Field label="URL Foto"><input className={inputCls} value={content.bridePhoto} onChange={(e) => set("bridePhoto", e.target.value)} placeholder="https://..." /></Field>
      </div>

      <SectionTitle>Acara — Akad Nikah</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal"><input type="date" className={inputCls} value={content.akadDate} onChange={(e) => set("akadDate", e.target.value)} /></Field>
        <Field label="Jam"><input className={inputCls} value={content.akadTime} onChange={(e) => set("akadTime", e.target.value)} placeholder="08.00 – 10.00 WIB" /></Field>
        <Field label="Tempat"><input className={inputCls} value={content.akadVenue} onChange={(e) => set("akadVenue", e.target.value)} /></Field>
        <Field label="Alamat"><input className={inputCls} value={content.akadAddress} onChange={(e) => set("akadAddress", e.target.value)} /></Field>
        <Field label="URL Google Maps"><input className={inputCls} value={content.akadMapsUrl} onChange={(e) => set("akadMapsUrl", e.target.value)} placeholder="https://maps.google.com/..." /></Field>
      </div>

      <SectionTitle>Acara — Resepsi</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal"><input type="date" className={inputCls} value={content.receptionDate} onChange={(e) => set("receptionDate", e.target.value)} /></Field>
        <Field label="Jam"><input className={inputCls} value={content.receptionTime} onChange={(e) => set("receptionTime", e.target.value)} placeholder="11.00 – 13.00 WIB" /></Field>
        <Field label="Tempat"><input className={inputCls} value={content.receptionVenue} onChange={(e) => set("receptionVenue", e.target.value)} /></Field>
        <Field label="Alamat"><input className={inputCls} value={content.receptionAddress} onChange={(e) => set("receptionAddress", e.target.value)} /></Field>
        <Field label="URL Google Maps"><input className={inputCls} value={content.receptionMapsUrl} onChange={(e) => set("receptionMapsUrl", e.target.value)} placeholder="https://maps.google.com/..." /></Field>
      </div>

      <SectionTitle>Love Story</SectionTitle>
      <div className="space-y-3">
        {content.loveStory.map((s, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_120px]">
            <input className={inputCls} placeholder="Judul" value={s.title} onChange={(e) => {
              const arr = [...content.loveStory]; arr[i] = { ...arr[i], title: e.target.value }; set("loveStory", arr);
            }} />
            <input className={inputCls} placeholder="Tahun" value={s.date} onChange={(e) => {
              const arr = [...content.loveStory]; arr[i] = { ...arr[i], date: e.target.value }; set("loveStory", arr);
            }} />
            <textarea className={`${inputCls} sm:col-span-2`} rows={2} placeholder="Cerita..." value={s.text} onChange={(e) => {
              const arr = [...content.loveStory]; arr[i] = { ...arr[i], text: e.target.value }; set("loveStory", arr);
            }} />
            <button type="button" className="text-left text-xs text-red-600" onClick={() => set("loveStory", content.loveStory.filter((_, j) => j !== i))}>
              Hapus bab ini
            </button>
          </div>
        ))}
        <button type="button" className="rounded-full border border-stone-300 px-4 py-2 text-sm" onClick={() => set("loveStory", [...content.loveStory, { title: "", date: "", text: "" }])}>
          + Tambah Bab Cerita
        </button>
      </div>

      <SectionTitle>Galeri & Musik</SectionTitle>
      <Field label="Galeri Foto — satu URL per baris">
        <textarea className={inputCls} rows={4} value={content.gallery.join("\n")} onChange={(e) => set("gallery", e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} placeholder="https://...jpg" />
      </Field>
      <div className="mt-4">
        <Field label="URL Musik Latar">
          <input className={inputCls} value={content.musicUrl} onChange={(e) => set("musicUrl", e.target.value)} placeholder="https://... (ditampilkan sebagai tautan putar di halaman publik)" />
        </Field>
      </div>

      <SectionTitle>Amplop Digital</SectionTitle>
      <div className="space-y-3">
        {content.bankAccounts.map((b, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-3">
            <input className={inputCls} placeholder="Bank / E-Wallet" value={b.bank} onChange={(e) => {
              const arr = [...content.bankAccounts]; arr[i] = { ...arr[i], bank: e.target.value }; set("bankAccounts", arr);
            }} />
            <input className={inputCls} placeholder="Nomor Rekening" value={b.number} onChange={(e) => {
              const arr = [...content.bankAccounts]; arr[i] = { ...arr[i], number: e.target.value }; set("bankAccounts", arr);
            }} />
            <input className={inputCls} placeholder="Atas Nama" value={b.holder} onChange={(e) => {
              const arr = [...content.bankAccounts]; arr[i] = { ...arr[i], holder: e.target.value }; set("bankAccounts", arr);
            }} />
            <button type="button" className="text-left text-xs text-red-600" onClick={() => set("bankAccounts", content.bankAccounts.filter((_, j) => j !== i))}>
              Hapus rekening ini
            </button>
          </div>
        ))}
        <button type="button" className="rounded-full border border-stone-300 px-4 py-2 text-sm" onClick={() => set("bankAccounts", [...content.bankAccounts, { bank: "", number: "", holder: "" }])}>
          + Tambah Rekening
        </button>
      </div>

      <SectionTitle>Privasi (PIN) & Ucapan Terima Kasih</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="PIN Undangan Privat (opsional, 4–6 digit)">
          <input
            className={inputCls}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="Kosongkan bila tanpa PIN"
          />
        </Field>
        <div className="flex items-end pb-2">
          <p className="text-xs leading-relaxed text-stone-500">
            Bila PIN dipasang, tautan umum undangan meminta PIN sebelum terbuka.
            Tautan per-tamu dari panel Bagikan di Dashboard tetap langsung
            terbuka tanpa PIN.
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-stone-200 bg-white p-4">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={thankYouEnabled}
            onChange={(e) => setThankYouEnabled(e.target.checked)}
            className="h-4 w-4"
          />
          Aktifkan Mode Terima Kasih (tampil setelah acara selesai)
        </label>
        <p className="mt-1 text-xs text-stone-500">
          Saat aktif, halaman publik menampilkan ucapan terima kasih ini
          menggantikan isi undangan (tamu masih bisa membuka undangan lewat
          tautan “Lihat undangan”).
        </p>
        {thankYouEnabled && (
          <div className="mt-4 grid gap-4">
            <Field label="Pesan Terima Kasih">
              <textarea
                className={inputCls}
                rows={4}
                value={thankYouMessage}
                onChange={(e) => setThankYouMessage(e.target.value)}
                placeholder="Terima kasih atas kehadiran dan doa restu Bapak/Ibu/Saudara/i..."
              />
            </Field>
            <Field label="URL Foto Terima Kasih (opsional)">
              <input className={inputCls} value={thankYouPhoto} onChange={(e) => setThankYouPhoto(e.target.value)} placeholder="https://..." />
            </Field>
          </div>
        )}
      </div>

      <SectionTitle>Desain</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Warna Utama (template: ${template.name})`}>
          <span className="flex items-center gap-3">
            <input type="color" value={design.primaryColor} onChange={(e) => setDesign({ ...design, primaryColor: e.target.value })} className="h-10 w-14 cursor-pointer rounded border border-stone-300" />
            <input className={inputCls} value={design.primaryColor} onChange={(e) => setDesign({ ...design, primaryColor: e.target.value })} />
          </span>
        </Field>
        <Field label="Font Judul">
          <select className={inputCls} value={design.displayFont} onChange={(e) => setDesign({ ...design, displayFont: e.target.value as typeof design.displayFont })}>
            <option>Playfair Display</option>
            <option>Cormorant Garamond</option>
            <option>Great Vibes</option>
          </select>
        </Field>
      </div>

      <div className="sticky bottom-4 mt-10 flex gap-3">
        <button onClick={save} disabled={saving} className="flex-1 rounded-full bg-gold py-3.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-50">
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
        <a href={`/dashboard/invitations/${invitation.id}/preview`} className="rounded-full border border-ink bg-white px-6 py-3.5 text-sm font-medium shadow-lg">
          Preview
        </a>
      </div>
    </div>
  );
}
