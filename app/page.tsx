import type { ReactNode } from "react";
import Link from "next/link";
import CatalogClient from "@/components/CatalogClient";
import { formatRupiah, readDB } from "@/lib/store";
import { paymentMode } from "@/lib/paymentMode";

export const dynamic = "force-dynamic";

// Nomor WhatsApp admin untuk CTA bantuan — ganti lewat env NEXT_PUBLIC_ADMIN_WA.
const ADMIN_WA = process.env.NEXT_PUBLIC_ADMIN_WA ?? "6281234567890";
const WA_TEXT = encodeURIComponent(
  "Halo Admin UndanganKita, saya ingin bertanya tentang undangan digital."
);
const WA_LINK = `https://wa.me/${ADMIN_WA}?text=${WA_TEXT}`;

const INCLUDED_FEATURES: { title: string; desc: string; label: string; icon: string }[] = [
  { title: "Nama Tamu di Setiap Undangan", icon: "user", desc: "Tautan khusus per tamu, namanya tertulis di sampul undangan.", label: "Semua paket" },
  { title: "RSVP & Rekap Kehadiran", icon: "clipboard", desc: "Tahu siapa yang hadir dan berapa orang, tercatat otomatis.", label: "Sesuai paket" },
  { title: "Ucapan & Doa dari Tamu", icon: "chat", desc: "Tamu menulis doa langsung di undangan lewat buku tamu.", label: "Semua paket" },
  { title: "Peta, Hitung Mundur & Kalender", icon: "calendar", desc: "Tamu diarahkan ke lokasi dan bisa menyimpan tanggal ke kalender sekali ketuk.", label: "Semua paket" },
  { title: "Amplop Digital", icon: "wallet", desc: "Nomor rekening & e-wallet dengan tombol salin, tanpa perlu bertanya lagi.", label: "Sesuai paket" },
  { title: "Foto & Galeri", icon: "image", desc: "Foto sampul, mempelai, dan album kenangan kalian.", label: "Semua paket" },
  { title: "Kisah Cinta", icon: "heart", desc: "Ceritakan perjalanan kalian dalam beberapa bab.", label: "Semua paket" },
  { title: "Musik Latar", icon: "music", desc: "Tambahkan lagu favorit sebagai pengiring undangan.", label: "Sesuai paket" },
  { title: "PIN Privat", icon: "lock", desc: "Tautan umum dikunci PIN; tautan per-tamu tetap langsung terbuka.", label: "Semua paket" },
  { title: "Layar Ucapan Hari H", icon: "monitor", desc: "Ucapan tamu tampil bergantian di TV atau proyektor gedung.", label: "Semua paket" },
  { title: "Ucapan Terima Kasih", icon: "mail", desc: "Setelah acara, halaman berubah menyapa tamu dengan terima kasih.", label: "Semua paket" },
  { title: "Lacak Siapa Sudah Membuka", icon: "eye", desc: "Lihat tamu bernama yang sudah membuka undanganmu dari dashboard.", label: "Semua paket" },
];

// Enam fitur utama yang tampil sebagai grid kartu di section
// "Semua Sudah Termasuk"; daftar lengkapnya tetap ada di tabel
// perbandingan paket.
const HIGHLIGHT_FEATURES = [
  "Nama Tamu di Setiap Undangan",
  "RSVP & Rekap Kehadiran",
  "Ucapan & Doa dari Tamu",
  "Amplop Digital",
  "Foto & Galeri",
  "Musik Latar",
];

// Ikon garis (stroke) untuk kartu fitur — gaya yang sama seperti
// kartu lama: tanpa kotak latar, satu warna aksen.
const FEATURE_ICONS: Record<string, ReactNode> = {
  user: (
    <>
      <circle cx="11" cy="8" r="3.5" />
      <path d="M5 20c.7-3.2 3-5 6-5 1.2 0 2.3.3 3.2.8" strokeLinecap="round" />
      <path d="M15.5 12.5l6 6M21.5 12.5l-6 6" strokeLinecap="round" transform="translate(-1.5 1.5) scale(0.85)" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M8.5 13.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  chat: (
    <>
      <path d="M20 12a8 8 0 1 1-3.5-6.6L20 5l-.6 3.4c.4 1.1.6 2.3.6 3.6z" strokeLinejoin="round" />
      <path d="M12 15.2s-2.6-1.5-2.6-3.1c0-.9 1-1.5 1.7-.9l.9.8.9-.8c.7-.6 1.7 0 1.7.9 0 1.6-2.6 3.1-2.6 3.1z" strokeLinejoin="round" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M16.5 15h.01" strokeLinecap="round" strokeWidth="2.2" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M4 18l5-5 3 3 3.5-3.5L20 17" strokeLinejoin="round" />
    </>
  ),
  music: (
    <>
      <path d="M9 18.5V6l10-2v11.5" strokeLinejoin="round" />
      <circle cx="6.5" cy="18.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
};

const TESTIMONIALS = [
  {
    names: "Andi & Sinta",
    city: "Jakarta Selatan",
    text: "Prosesnya simpel: coba dulu temanya gratis, isi data, lihat hasilnya, baru bayar saat sudah cocok. Tamu juga senang karena ada hitung mundur dan tombol lokasi.",
  },
  {
    names: "Budi & Rina",
    city: "Jombang",
    text: "Fitur lacak pembuka membantu kami tahu siapa saja yang sudah menerima undangan. Amplop digitalnya praktis, tamu tinggal salin nomor rekening.",
  },
  {
    names: "Romeo & Juliet",
    city: "Surabaya",
    text: "Preview dengan nama kami sendiri bikin yakin memilih tema. Setelah acara, halaman terima kasihnya jadi penutup yang manis untuk dibagikan lagi.",
  },
];

const FAQS = [
  {
    q: "Bagaimana cara memesan undangan?",
    a: "Pilih tema dari katalog, ketuk Coba Gratis untuk membuat draft undangan, isi data mempelai dan acara di editor, lalu lihat hasilnya lewat Preview. Bila sudah cocok, pilih paket dan selesaikan pembayaran — undangan langsung aktif dan bisa dipublikasikan.",
  },
  {
    q: "Apakah bisa dicoba dulu sebelum bayar?",
    a: "Bisa. Draft gratis dapat dibuat tanpa pembayaran: kamu bisa mengisi seluruh konten, mengubah desain, dan melihat preview sepuasnya. Pembayaran hanya diperlukan untuk mengaktifkan undangan agar halaman publiknya bisa dibuka tamu.",
  },
  {
    q: "Bagaimana cara bayarnya?",
    a: "Lewat payment gateway Midtrans: QRIS, virtual account bank, dan e-wallet. Aktivasi terjadi otomatis setelah pembayaran terkonfirmasi melalui webhook — tidak perlu konfirmasi manual. (Selama kunci Midtrans belum dipasang, situs berjalan dalam mode demo dengan pembayaran simulasi berlabel jelas.)",
  },
  {
    q: "Kapan masa aktif undangan dihitung?",
    a: "Sejak pembayaran berhasil dikonfirmasi, bukan sejak pemesanan: Basic 30 hari, Standard 90 hari, Premium 180 hari. Masa aktif dapat diperpanjang kapan pun dari dashboard; perpanjangan saat masih aktif ditambahkan dari tanggal berakhir saat ini.",
  },
  {
    q: "Bisakah undangan dikunci agar tidak dibuka sembarang orang?",
    a: "Bisa. Pasang PIN 4–6 digit di editor: tautan umum akan meminta PIN, sedangkan tautan khusus per-tamu yang kamu bagikan dari dashboard tetap langsung terbuka. Kamu juga dapat melihat tamu bernama yang sudah membuka undanganmu.",
  },
  {
    q: "Saya tidak sempat mengisi sendiri, bisa dibantu?",
    a: "Bisa — hubungi admin lewat tombol WhatsApp di halaman ini. Kirim data mempelai, acara, dan foto, lalu admin bantu memasukkannya ke undanganmu.",
  },
];

export default async function HomePage() {
  // Mode pembayaran aktif menentukan banner demo & jawaban FAQ pembayaran.
  // JANGAN pakai isMidtransConfigured() di sini: di mode QRIS manual kunci
  // Midtrans memang kosong, tapi pembayaran sungguhan berjalan — banner
  // "Mode DEMO" tidak boleh tampil.
  const mode = paymentMode();
  const faqs = FAQS.map((f) =>
    f.q === "Bagaimana cara bayarnya?"
      ? {
          ...f,
          a:
            mode === "qris"
              ? "Lewat QRIS: pindai kode QR di halaman pembayaran, transfer nominal persis yang tampil, lalu unggah bukti pembayaran. Admin memverifikasi dan mengaktifkan undanganmu setelah pembayaran terkonfirmasi."
              : mode === "midtrans"
                ? "Lewat payment gateway Midtrans: QRIS, virtual account bank, dan e-wallet. Aktivasi terjadi otomatis setelah pembayaran terkonfirmasi melalui webhook — tidak perlu konfirmasi manual."
                : "Lewat payment gateway Midtrans: QRIS, virtual account bank, dan e-wallet. Aktivasi terjadi otomatis setelah pembayaran terkonfirmasi melalui webhook — tidak perlu konfirmasi manual. (Selama kunci Midtrans belum dipasang, situs berjalan dalam mode demo dengan pembayaran simulasi berlabel jelas.)",
        }
      : f
  );
  const db = await readDB();
  const templates = db.templates.filter((t) => t.status === "published");
  const packages = db.packages.filter((p) => p.status === "active");

  const hasFeature = (features: string[], keyword: string) =>
    features.some((f) => f.toLowerCase().includes(keyword.toLowerCase()));
  const compareRows: { label: string; values: (p: (typeof packages)[number]) => string }[] = [
    { label: "Harga", values: (p) => formatRupiah(p.price) },
    { label: "Masa aktif", values: (p) => `${p.durationDays} hari` },
    { label: "Galeri foto", values: () => "✓" },
    { label: "RSVP & buku tamu", values: (p) => (hasFeature(p.features, "RSVP") ? "✓" : "—") },
    { label: "Amplop digital", values: (p) => (hasFeature(p.features, "Amplop") ? "✓" : "—") },
    { label: "Musik latar", values: (p) => (hasFeature(p.features, "Musik") ? "✓" : "—") },
    { label: "Nama tamu per tautan", values: () => "✓" },
    { label: "PIN privat", values: () => "✓" },
    { label: "Layar Ucapan hari H", values: () => "✓" },
    { label: "Lacak pembuka undangan", values: () => "✓" },
    { label: "Ucapan terima kasih", values: () => "✓" },
    { label: "Ubah data", values: () => "Sepuasnya" },
  ];

  return (
    <div className="overflow-x-clip">
      {/* 1) HERO */}
      <section className="bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:py-20">
          <h1 className="mx-auto max-w-2xl font-display text-4xl leading-[1.40625] sm:text-5xl sm:leading-[1.40625]">
            Wujudkan Undangan Pernikahan Impianmu dengan Lebih Praktis
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-stone-600">
            Mulai buat undangan pernikahan impianmu secara gratis. Pilih desain favorit dan personalisasikan sesuai momen spesialmu.
          </p>
          <div className="mx-auto mt-8 flex max-w-md flex-col justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap">
            <a href="#katalog" className="rounded-full bg-gold px-6 py-3 text-center text-sm font-semibold text-white hover:opacity-90">
              Coba Gratis Sekarang
            </a>
            <Link href="/invitation/andi-sinta" className="rounded-full border border-ink px-6 py-3 text-center text-sm font-medium hover:border-gold hover:text-gold hover:bg-white active:border-gold active:text-gold dark:hover:bg-slate-800">
              Lihat Contoh Undangan
            </Link>
          </div>
          {mode === "demo" && (
            <p className="mx-auto mt-6 max-w-lg rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              Mode DEMO aktif: pembayaran disimulasikan (label SANDBOX-SIMULASI) karena kunci
              Midtrans belum diatur. Akun demo — user@demo.id / user123 · admin@demo.id / admin123
            </p>
          )}
        </div>
      </section>

      {/* 2) TEMA PILIHAN */}
      <section id="katalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:py-14">
        <h2 className="font-display text-3xl">Katalog Undangan</h2>
        <p className="mb-8 mt-1 text-stone-500">
          Pilih tema dan buat undangan pernikahan impianmu sekarang, coba gratis tanpa perlu login akun
        </p>
        <CatalogClient templates={templates} categories={db.categories} />
      </section>

      {/* 3) KEUNGGULAN — SEMUA SUDAH TERMASUK (grid kartu biasa) */}
      <section className="border-t border-stone-200 bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="text-center text-sm font-medium text-stone-500">
            Satu tautan untuk semua tamu. Ini yang kamu dapat, dan di paket mana tersedia.
          </p>
          <h2 className="mt-4 text-center font-display text-3xl sm:text-4xl">Semua Sudah Termasuk</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED_FEATURES.filter((f) => HIGHLIGHT_FEATURES.includes(f.title)).map((f) => (
              <div key={f.title} className="rounded-2xl border border-stone-200 bg-white p-6">
                <div className="flex items-center gap-4">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-8 w-8 shrink-0 text-gold"
                    aria-hidden="true"
                  >
                    {FEATURE_ICONS[f.icon]}
                  </svg>
                  <h3 className="font-display text-lg leading-snug">{f.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-stone-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4) CARA PESAN */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h2 className="text-center font-display text-3xl">Cara Pesan</h2>
        <p className="mt-1 text-center text-stone-500">Empat langkah saja — lihat dulu hasilnya, bayar setelah cocok.</p>
        <div className="mt-10 grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["1", "Pilih Tema", "Lihat contoh tiap tema, pilih yang paling kamu suka."],
            ["2", "Isi Data Singkat", "Nama, orang tua, tanggal & tempat acara lewat draft gratis. Sisanya bisa menyusul."],
            ["3", "Lihat Hasilnya", "Undangan langsung jadi sebagai draft. Cek dan ubah dulu, belum perlu bayar."],
            ["4", "Bayar & Sebar", "Sudah cocok? Aktifkan dengan paket, lalu bagikan tautan bernama ke tiap tamu lewat WhatsApp."],
          ].map(([n, t, d]) => (
            <div key={n}>
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gold font-display text-lg font-semibold text-white">{n}</div>
              <h3 className="mt-3 font-display text-lg">{t}</h3>
              <p className="mt-1 text-sm text-stone-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5) TESTIMONI */}
      <section id="testimoni" className="scroll-mt-20 border-t border-stone-200 bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <h2 className="text-center font-display text-3xl">Kata Mereka</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.names} className="rounded-2xl border border-stone-200 bg-white p-6">
                <p className="text-gold" aria-hidden>★★★★★</p>
                <blockquote className="mt-3 text-sm leading-relaxed text-stone-600">“{t.text}”</blockquote>
                <figcaption className="mt-4">
                  <span className="font-display text-lg">{t.names}</span>
                  <span className="block text-xs text-stone-500">Pernikahan, {t.city}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-stone-400">
            Testimoni contoh dari pengguna demo untuk ilustrasi tampilan — bukan klaim pelanggan berbayar.
          </p>
        </div>
      </section>

      {/* 6) PAKET & PERBANDINGAN */}
      <section id="paket" className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:py-14">
          <h2 className="text-center font-display text-3xl">Paket & Harga</h2>
          <p className="mb-10 mt-1 text-center text-stone-500">
            Semua paket sudah termasuk nama tamu tanpa batas, PIN privat, layar ucapan, dan
            lacak pembuka. Masa aktif dihitung sejak pembayaran berhasil.
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            {packages.map((p) => {
              const featured = p.name === "Standard";
              return (
                <div
                  key={p.id}
                  className={
                    featured
                      ? "relative rounded-2xl border-2 border-gold bg-white p-6 text-center shadow-lg ring-1 ring-gold md:-translate-y-1"
                      : "rounded-2xl border border-stone-200 bg-cream p-6 text-center"
                  }
                >
                  {featured && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-3 py-1 text-xs font-semibold text-white shadow">
                      Paling Populer
                    </span>
                  )}
                  <h3 className="font-display text-xl">{p.name}</h3>
                  <p className="mt-1 text-sm text-stone-500">{p.description}</p>
                  <p className="mt-4 font-display text-3xl font-semibold">{formatRupiah(p.price)}</p>
                  <p className="text-sm text-stone-500">{p.durationDays} hari masa aktif</p>
                  <ul className="mt-4 space-y-1 text-sm text-stone-600">
                    {p.features.map((f) => (
                      <li key={f}>✓ {f}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <h3 className="mt-14 text-center font-display text-2xl">Bandingkan Semua Paket</h3>
          <div className="mx-auto mt-6 max-w-3xl overflow-x-auto rounded-2xl border border-stone-200">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3">Fitur</th>
                  {packages.map((p) => (
                    <th key={p.id} className={`px-4 py-3 text-center ${p.name === "Standard" ? "font-bold text-ink" : ""}`}>{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr key={row.label} className="border-t border-stone-100">
                    <td className="px-4 py-3 font-medium">{row.label}</td>
                    {packages.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-center text-stone-600">{row.values(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7) FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-10 sm:py-14">
        <h2 className="text-center font-display text-3xl">Sering Ditanyakan</h2>
        <div className="mt-8 space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-stone-200 bg-white px-5 py-4">
              <summary className="cursor-pointer list-none font-medium">
                {f.q}
                <span className="float-right text-gold transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 8) CTA WHATSAPP ADMIN */}
      <section className="border-t border-stone-200 bg-cream">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:py-14">
          <h2 className="font-display text-3xl">Masih Ragu?</h2>
          <p className="mx-auto mt-2 max-w-md text-stone-600">
            Ngobrol dulu dengan admin soal tema, paket, atau cara mengisi data.
            Gratis dan tanpa kewajiban pesan — dibantu mengisi data juga bisa.
          </p>
          <a
            href={WA_LINK}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-block rounded-full bg-[#25D366] px-8 py-3.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Chat Admin via WhatsApp
          </a>
        </div>
      </section>

      {/* Tombol WhatsApp melayang */}
      <a
        href={WA_LINK}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat Admin via WhatsApp"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:opacity-90"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden>
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.9-4.45 9.9-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.03a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.12.82.83-3.04-.19-.31a8.08 8.08 0 0 1-1.24-4.28c0-4.47 3.64-8.11 8.15-8.11 4.5 0 8.14 3.64 8.14 8.11 0 4.47-3.64 8.12-8.14 8.12zm4.45-6.08c-.24-.12-1.35-.67-1.49-.74-.15-.07-.25-.1-.36.1-.1.21-.4.5-.49.6-.09.1-.18.12-.34.04-.16-.08-.68-.25-1.3-.8-.48-.43-.8-1.02-.9-1.19-.09-.17-.01-.26.07-.35.07-.07.16-.18.24-.27.08-.09.1-.15.16-.25.05-.1.02-.19-.01-.26-.04-.07-.36-.85-.51-1.19-.13-.31-.27-.27-.37-.27h-.31c-.11 0-.29.04-.45.21-.16.17-.61.6-.61 1.47s.63 1.71.71 1.83c.09.12 1.24 1.89 3 2.65.42.18.75.29 1 .37.42.13.8.11 1.1.07.34-.05 1.04-.42 1.27-.85.23-.44.23-.81.17-.89-.07-.07-.22-.13-.46-.25z" />
        </svg>
      </a>
    </div>
  );
}
