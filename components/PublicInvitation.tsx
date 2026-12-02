"use client";

import { useRef, useState } from "react";
import type { Invitation, InvitationLanguage, InvitationTemplate, TemplateLayout } from "@/lib/types";
import { formatDateForLang, getDict, youtubeVideoId } from "@/lib/i18n";
import { googleCalendarUrl } from "@/lib/calendar";
import Countdown from "./Countdown";
import CopyButton from "./CopyButton";
import RsvpForm from "./RsvpForm";

const LANGS: { code: InvitationLanguage; label: string }[] = [
  { code: "id", label: "ID" },
  { code: "en", label: "EN" },
  { code: "ms", label: "MS" },
];

// Nama font (Google Fonts) → stack CSS variable yang dimuat di layout.
const FONT_STACK: Record<string, string> = {
  "Playfair Display": "var(--font-playfair)",
  "Cormorant Garamond": "var(--font-cormorant)",
  "Great Vibes": "var(--font-greatvibes)",
  Montserrat: "var(--font-montserrat)",
  Poppins: "var(--font-poppins)",
  Inter: "var(--font-inter)",
  Quicksand: "var(--font-quicksand)",
  "Dancing Script": "var(--font-dancing)",
};
const fontStack = (name?: string) =>
  (name && FONT_STACK[name]) || (name ? `"${name}", sans-serif` : "inherit");

// Layout cadangan bila config lama belum punya field layout: simpulkan dari slug.
function inferLayout(slug: string): TemplateLayout {
  if (slug.includes("minimal")) return "modern";
  if (slug.includes("rustic") || slug.includes("botanical")) return "botanikal";
  return "klasik";
}
const DEFAULT_BODY_FONT: Record<TemplateLayout, string> = {
  klasik: "Poppins",
  modern: "Inter",
  botanikal: "Quicksand",
};

function hexA(hex: string, alpha: number): string {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex ?? "");
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// Ornamen pemisah klasik: garis ganda halus + belah ketupat di tengah.
function FlourishDivider({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg width="180" height="24" viewBox="0 0 180 24" fill="none" aria-hidden="true" className={`mx-auto ${className}`}>
      <line x1="6" y1="12" x2="66" y2="12" stroke={color} strokeWidth="1" />
      <line x1="114" y1="12" x2="174" y2="12" stroke={color} strokeWidth="1" />
      <path d="M90 4 L98 12 L90 20 L82 12 Z" stroke={color} strokeWidth="1" />
      <circle cx="74" cy="12" r="1.8" fill={color} />
      <circle cx="106" cy="12" r="1.8" fill={color} />
      <path d="M16 8 L20 12 L16 16 L12 12 Z" fill={color} opacity="0.55" />
      <path d="M164 8 L168 12 L164 16 L160 12 Z" fill={color} opacity="0.55" />
    </svg>
  );
}

// Ornamen pemisah botanikal: ranting melengkung dengan daun-daun kecil.
function LeafDivider({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg width="170" height="30" viewBox="0 0 170 30" fill="none" aria-hidden="true" className={`mx-auto ${className}`}>
      <path d="M8 23 C 55 13, 115 13, 162 23" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="42" cy="13" rx="11" ry="4.2" transform="rotate(-28 42 13)" fill={color} opacity="0.8" />
      <ellipse cx="68" cy="9" rx="12" ry="4.6" transform="rotate(-13 68 9)" fill={color} opacity="0.8" />
      <ellipse cx="97" cy="9" rx="12" ry="4.6" transform="rotate(11 97 9)" fill={color} opacity="0.8" />
      <ellipse cx="124" cy="12" rx="11" ry="4.2" transform="rotate(26 124 12)" fill={color} opacity="0.8" />
      <circle cx="85" cy="17" r="2" fill={color} />
    </svg>
  );
}

// Ranting daun kecil untuk sudut kartu/foto layout botanikal.
function LeafSprig({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg width="54" height="54" viewBox="0 0 60 60" fill="none" aria-hidden="true" className={className}>
      <path d="M8 52 C 20 34, 34 20, 52 8" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="19" cy="37" rx="10" ry="4" transform="rotate(-45 19 37)" fill={color} opacity="0.75" />
      <ellipse cx="29" cy="27" rx="10" ry="4" transform="rotate(-45 29 27)" fill={color} opacity="0.75" />
      <ellipse cx="39" cy="17" rx="8.5" ry="3.5" transform="rotate(-45 39 17)" fill={color} opacity="0.75" />
    </svg>
  );
}

// Renderer halaman undangan — dipakai untuk halaman publik DAN preview
// template/editor. Tema berasal dari config template: layout menentukan
// STRUKTUR & karakter visual (klasik/modern/botanikal), bukan hanya warna.
export default function PublicInvitation({
  invitation,
  template,
  guestName,
  interactive = true,
  rsvps = [],
}: {
  invitation: Invitation;
  template: InvitationTemplate;
  guestName?: string;
  interactive?: boolean;
  rsvps?: { guestName: string; message: string; attendanceStatus: string }[];
}) {
  const c = invitation.content;
  const primary = invitation.design.primaryColor || template.config.primaryColor;
  const bg = template.config.backgroundColor;
  // Layout & font isi selalu dari config template; font display boleh
  // ditimpa pilihan pemilik undangan (design.displayFont dari editor).
  const layout: TemplateLayout = template.config.layout ?? inferLayout(template.slug);
  const isModern = layout === "modern";
  const isBotanical = layout === "botanikal";
  const fontFamily = fontStack(invitation.design.displayFont || template.config.displayFont);
  const bodyFontFamily = fontStack(template.config.bodyFont || DEFAULT_BODY_FONT[layout]);
  const [opened, setOpened] = useState(!interactive);
  // Fase C — bahasa halaman: awal dari design.language, tamu bisa berganti.
  const [lang, setLang] = useState<InvitationLanguage>(invitation.design.language ?? "id");
  const t = getDict(lang);
  const countdownTarget = c.receptionDate || c.akadDate;
  const coupleTitle = `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`;
  const publicUrl = typeof window !== "undefined" ? window.location.href : "";
  const waShare = `https://wa.me/?text=${encodeURIComponent(
    `Undangan Pernikahan ${coupleTitle} — ${publicUrl}`
  )}`;
  const videoId = youtubeVideoId(c.youtubeUrl);

  // Fase C — musik latar asli: elemen <audio loop> yang mulai diputar saat
  // tamu menekan "Buka Undangan" (interaksi pengguna, sesuai kebijakan
  // autoplay browser), dengan tombol melayang untuk jeda/putar.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  function toggleMusic() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play().then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    } else {
      a.pause();
      setMusicPlaying(false);
    }
  }
  function openInvitation() {
    setOpened(true);
    const a = audioRef.current;
    if (a && c.musicUrl) {
      a.play().then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    }
  }

  // ---- Primitif per layout ----
  const alignCls = isModern ? "text-left" : "text-center";
  const btnPrimaryCls = isModern
    ? "rounded-none px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-white"
    : isBotanical
      ? "rounded-full px-7 py-3 text-sm font-semibold text-white shadow-md"
      : "rounded-full px-7 py-2.5 text-sm font-semibold text-white";
  const btnOutlineCls = isModern
    ? "inline-block rounded-none border px-4 py-2 text-xs font-bold uppercase tracking-[0.15em]"
    : "inline-block rounded-full border px-4 py-2 text-sm font-medium";
  const itemRadius = isModern ? "rounded-none" : isBotanical ? "rounded-2xl" : "rounded-xl";
  const countdownBox = isModern ? "rounded-none" : isBotanical ? "rounded-[1.4rem]" : "rounded-2xl";

  const Section = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
    <section className={`mx-auto w-full max-w-2xl px-5 ${isModern ? "py-14" : "py-10"} ${alignCls} ${className}`}>{children}</section>
  );

  // Heading section: klasik = serif tengah + flourish; modern = bar aksen +
  // judul sans tegas rata kiri; botanikal = script besar + ranting daun.
  const Heading = ({ children }: { children: React.ReactNode }) => {
    if (isModern) {
      return (
        <div className="mb-8">
          <div className="mb-4 h-[3px] w-10" style={{ backgroundColor: primary }} />
          <h2 className="text-3xl font-bold uppercase tracking-wide sm:text-4xl" style={{ fontFamily, color: template.config.textColor }}>
            {children}
          </h2>
        </div>
      );
    }
    if (isBotanical) {
      return (
        <div className="mb-6">
          <h2 className="text-4xl leading-snug sm:text-5xl" style={{ fontFamily, color: primary }}>
            {children}
          </h2>
          <LeafDivider color={primary} className="mt-1" />
        </div>
      );
    }
    return (
      <div className="mb-6">
        <h2 className="text-3xl sm:text-4xl" style={{ fontFamily, color: primary }}>
          {children}
        </h2>
        <FlourishDivider color={primary} className="mt-2" />
      </div>
    );
  };

  // Pemisah mandiri (cover & penutup).
  const Divider = () =>
    isModern ? (
      <div className="my-6 h-px w-full bg-stone-300/80" />
    ) : isBotanical ? (
      <LeafDivider color={primary} className="my-4" />
    ) : (
      <FlourishDivider color={primary} className="my-4" />
    );

  // Kartu acara/amplop: klasik berbatas ganda, modern kotak tegas,
  // botanikal membulat lembut dengan aksen daun di sudut.
  const EventCard = ({ children }: { children: React.ReactNode }) => {
    if (isModern) {
      return <div className="h-full rounded-none border border-stone-200 bg-white p-6 text-left">{children}</div>;
    }
    if (isBotanical) {
      return (
        <div className="relative h-full rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <LeafSprig color={primary} className="absolute -top-3 right-2" />
          {children}
        </div>
      );
    }
    return (
      <div className="h-full rounded-3xl border bg-white p-1.5 shadow-sm" style={{ borderColor: hexA(primary, 0.45) }}>
        <div className="h-full rounded-[1.35rem] border px-5 py-6 text-center" style={{ borderColor: hexA(primary, 0.45) }}>
          {children}
        </div>
      </div>
    );
  };

  const rootStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: template.config.textColor,
    fontFamily: bodyFontFamily,
    ...(isBotanical
      ? {
          backgroundImage: `radial-gradient(${hexA(template.config.secondaryColor, 0.16)} 1.1px, transparent 1.1px)`,
          backgroundSize: "22px 22px",
        }
      : {}),
  };

  return (
    <div style={rootStyle} className="template-surface min-h-screen">
      {c.musicUrl && (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <audio ref={audioRef} src={c.musicUrl} loop preload="none" />
      )}
      {/* ---------- COVER ---------- */}
      {!opened ? (
        isModern ? (
          <div className="flex min-h-[100dvh] flex-col justify-center px-6 py-12">
            <div className="mx-auto w-full max-w-2xl">
              <div className="mb-5 h-[3px] w-12" style={{ backgroundColor: primary }} />
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-stone-500">{t.coverLabel}</p>
              <h1 className="mt-5 text-6xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-7xl" style={{ fontFamily }}>
                {coupleTitle}
              </h1>
              {countdownTarget && <p className="mt-5 text-stone-600">{formatDateForLang(countdownTarget, lang)}</p>}
              <div className="mt-10 border-t-2 pt-6" style={{ borderColor: primary }}>
                <p className="text-sm text-stone-500">{t.addressedTo}</p>
                <p className="mt-1 text-xl font-semibold" style={{ fontFamily }}>{guestName || t.guestFallback}</p>
                <button onClick={openInvitation} className={`mt-6 ${btnPrimaryCls}`} style={{ backgroundColor: primary }}>
                  {t.openButton}
                </button>
              </div>
            </div>
          </div>
        ) : isBotanical ? (
          <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 py-10 text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-stone-500">{t.coverLabel}</p>
            <LeafDivider color={primary} className="mt-4" />
            <h1 className="mt-3 text-6xl leading-tight sm:text-7xl" style={{ fontFamily, color: primary }}>
              {coupleTitle}
            </h1>
            {countdownTarget && <p className="mt-4 text-stone-600">{formatDateForLang(countdownTarget, lang)}</p>}
            <div className="relative mt-10 rounded-3xl bg-white px-8 py-6 shadow-md">
              <LeafSprig color={primary} className="absolute -left-3 -top-3 -scale-x-100" />
              <LeafSprig color={primary} className="absolute -bottom-3 -right-3 rotate-180" />
              <p className="text-sm text-stone-500">{t.addressedTo}</p>
              <p className="mt-1 text-lg font-semibold" style={{ fontFamily }}>{guestName || t.guestFallback}</p>
              <button onClick={openInvitation} className={`mt-4 ${btnPrimaryCls}`} style={{ backgroundColor: primary }}>
                {t.openButton}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
            <div className="w-full max-w-xl rounded-[2rem] border p-2" style={{ borderColor: hexA(primary, 0.5) }}>
              <div className="rounded-[1.7rem] border px-6 py-12 text-center" style={{ borderColor: hexA(primary, 0.5) }}>
                <p className="text-xs uppercase tracking-[0.3em] text-stone-500">{t.coverLabel}</p>
                <FlourishDivider color={primary} className="mt-4" />
                <h1 className="mt-3 text-5xl leading-tight sm:text-6xl" style={{ fontFamily, color: primary }}>
                  {coupleTitle}
                </h1>
                {countdownTarget && <p className="mt-4 text-stone-600">{formatDateForLang(countdownTarget, lang)}</p>}
                <div className="mx-auto mt-10 max-w-sm rounded-2xl border bg-white/80 p-1.5" style={{ borderColor: hexA(primary, 0.4) }}>
                  <div className="rounded-[1.15rem] border px-5 py-4" style={{ borderColor: hexA(primary, 0.4) }}>
                    <p className="text-sm text-stone-500">{t.addressedTo}</p>
                    <p className="mt-1 text-lg font-semibold" style={{ fontFamily }}>{guestName || t.guestFallback}</p>
                    <button onClick={openInvitation} className={`mt-4 ${btnPrimaryCls}`} style={{ backgroundColor: primary }}>
                      {t.openButton}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          {/* Fase C — pemilih bahasa tamu */}
          <div className={`flex gap-1 pt-5 ${isModern ? "justify-start px-5" : "justify-center"}`} role="group" aria-label="Bahasa / Language">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                className={`border px-3 py-1 text-xs font-semibold ${isModern ? "rounded-none" : "rounded-full"}`}
                style={
                  lang === l.code
                    ? { backgroundColor: primary, borderColor: primary, color: "#fff" }
                    : { borderColor: primary, color: primary }
                }
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* ---------- PEMBUKA ---------- */}
          <Section>
            <p className="text-xs uppercase tracking-[0.3em] text-stone-500">{t.theWeddingOf}</p>
            <h1
              className={
                isModern
                  ? "mt-4 text-5xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-6xl"
                  : isBotanical
                    ? "mt-4 text-6xl leading-tight sm:text-7xl"
                    : "mt-4 text-5xl leading-tight sm:text-6xl"
              }
              style={{ fontFamily, color: isModern ? template.config.textColor : primary }}
            >
              {coupleTitle}
            </h1>
            {!isModern && <Divider />}
            {countdownTarget && (
              <>
                <p className="mt-4 text-stone-600">{formatDateForLang(countdownTarget, lang)}</p>
                <div className="mt-8">
                  <Countdown
                    targetISO={countdownTarget}
                    color={primary}
                    labels={t.countdown}
                    boxClassName={countdownBox}
                    fontFamily={fontFamily}
                    align={isModern ? "left" : "center"}
                  />
                </div>
              </>
            )}
            <p className={`mt-8 max-w-xl leading-relaxed text-stone-600 ${isModern ? "" : "mx-auto"}`}>{c.openingText}</p>
          </Section>

          {/* ---------- MEMPELAI ---------- */}
          <Section>
            <Heading>{t.coupleHeading}</Heading>
            <div className="grid gap-10 sm:grid-cols-2">
              {[
                { photo: c.groomPhoto, name: c.groomName, father: c.groomFather, mother: c.groomMother, label: t.groomLabel },
                { photo: c.bridePhoto, name: c.brideName, father: c.brideFather, mother: c.brideMother, label: t.brideLabel },
              ].map((p, i) => (
                <div key={i} className={isModern ? "text-left" : ""}>
                  {isModern ? (
                    p.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.photo} alt={p.name} className="aspect-[3/4] w-full rounded-none object-cover" />
                    ) : (
                      <div className="flex aspect-[3/4] w-full items-center justify-center rounded-none bg-stone-200 text-6xl font-bold" style={{ fontFamily, color: primary }}>
                        {p.name?.charAt(0) || "?"}
                      </div>
                    )
                  ) : isBotanical ? (
                    <div className="relative mx-auto w-44">
                      <LeafSprig color={primary} className="absolute -right-4 -top-4 z-10" />
                      {p.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.photo} alt={p.name} className="h-56 w-44 rounded-3xl object-cover shadow-md" />
                      ) : (
                        <div className="flex h-56 w-44 items-center justify-center rounded-3xl bg-stone-200 text-4xl" style={{ fontFamily, color: primary }}>
                          {p.name?.charAt(0) || "?"}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mx-auto w-44 rounded-t-[999px] rounded-b-3xl border p-1.5" style={{ borderColor: hexA(primary, 0.45) }}>
                      {p.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.photo} alt={p.name} className="h-52 w-full rounded-t-[999px] rounded-b-3xl object-cover" />
                      ) : (
                        <div className="flex h-52 w-full items-center justify-center rounded-t-[999px] rounded-b-3xl bg-stone-200 text-4xl" style={{ fontFamily, color: primary }}>
                          {p.name?.charAt(0) || "?"}
                        </div>
                      )}
                    </div>
                  )}
                  <p className={`mt-4 text-xs uppercase tracking-widest ${isModern ? "font-semibold" : "text-stone-500"}`} style={isModern ? { color: primary } : undefined}>
                    {p.label}
                  </p>
                  <h3
                    className={
                      isModern
                        ? "mt-1 text-2xl font-bold"
                        : isBotanical
                          ? "mt-1 text-4xl leading-snug"
                          : "mt-1 text-2xl"
                    }
                    style={{ fontFamily, color: isBotanical ? primary : undefined }}
                  >
                    {p.name || "-"}
                  </h3>
                  <p className="mt-1 text-sm text-stone-500">
                    {t.childOf} {p.father || "-"} & {p.mother || "-"}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          {/* ---------- ACARA ---------- */}
          <Section>
            <Heading>{t.saveTheDate}</Heading>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { kind: "akad" as const, title: t.akadTitle, date: c.akadDate, time: c.akadTime, venue: c.akadVenue, address: c.akadAddress, maps: c.akadMapsUrl },
                { kind: "resepsi" as const, title: t.receptionTitle, date: c.receptionDate, time: c.receptionTime, venue: c.receptionVenue, address: c.receptionAddress, maps: c.receptionMapsUrl },
              ].map((ev, i) => {
                const gcal = ev.date
                  ? googleCalendarUrl({
                      title: `${ev.title} — ${coupleTitle}`,
                      date: ev.date,
                      time: ev.time,
                      location: [ev.venue, ev.address].filter(Boolean).join(", "),
                      details: `Undangan pernikahan ${coupleTitle}`,
                    })
                  : null;
                const dayNum = ev.date ? new Date(`${ev.date}T00:00:00`).getDate() : null;
                // Tombol lokasi: pakai tautan Google Maps eksplisit dari
                // editor bila diisi; bila kosong, bangun otomatis dari
                // nama tempat + alamat. Tanpa keduanya, tombol disembunyikan.
                const locationText = [ev.venue, ev.address].filter(Boolean).join(", ");
                const mapsHref = ev.maps?.trim()
                  ? ev.maps
                  : locationText
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`
                    : null;
                return (
                <EventCard key={i}>
                  {isModern && dayNum !== null ? (
                    <div className="flex items-end gap-3">
                      <span className="text-6xl font-extrabold leading-none" style={{ fontFamily, color: primary }}>
                        {String(dayNum).padStart(2, "0")}
                      </span>
                      <span className="pb-1 text-sm font-medium leading-tight text-stone-500">
                        {ev.date ? formatDateForLang(ev.date, lang) : "-"}
                        <br />
                        {ev.time}
                      </span>
                    </div>
                  ) : null}
                  <h3
                    className={
                      isModern
                        ? "mt-4 text-lg font-bold uppercase tracking-wide"
                        : isBotanical
                          ? "text-3xl leading-snug"
                          : "text-xl"
                    }
                    style={{ fontFamily, color: primary }}
                  >
                    {ev.title}
                  </h3>
                  {!isModern && (
                    <>
                      <p className="mt-3 font-medium">{ev.date ? formatDateForLang(ev.date, lang) : "-"}</p>
                      <p className="text-sm text-stone-500">{ev.time}</p>
                    </>
                  )}
                  <p className="mt-3 font-medium">{ev.venue}</p>
                  <p className="text-sm text-stone-500">{ev.address}</p>
                  <div className={`mt-4 flex flex-wrap gap-2 ${isModern ? "" : "justify-center"}`}>
                    {mapsHref && (
                      <a href={mapsHref} target="_blank" rel="noreferrer" className={btnOutlineCls} style={{ borderColor: primary, color: primary }}>
                        {t.mapsButton}
                      </a>
                    )}
                    {gcal && (
                      <a href={gcal} target="_blank" rel="noreferrer" className={btnOutlineCls} style={{ borderColor: primary, color: primary }}>
                        {t.calendarButton}
                      </a>
                    )}
                    {interactive && ev.date && (
                      <a href={`/api/invitations/by-slug/${invitation.slug}/calendar?event=${ev.kind}`} className={btnOutlineCls} style={{ borderColor: primary, color: primary }}>
                        {t.icsButton}
                      </a>
                    )}
                  </div>
                </EventCard>
                );
              })}
            </div>
          </Section>

          {/* ---------- LOVE STORY ---------- */}
          {c.loveStory.length > 0 && (
            <Section>
              <Heading>{t.loveStory}</Heading>
              <div className="space-y-6 text-left">
                {c.loveStory.map((s, i) => (
                  <div
                    key={i}
                    className={`border border-stone-200 bg-white p-5 shadow-sm ${isModern ? "rounded-none border-l-4" : isBotanical ? "rounded-3xl" : "rounded-2xl"}`}
                    style={isModern ? { borderLeftColor: primary } : undefined}
                  >
                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: primary }}>{s.date}</p>
                    <h3 className={`mt-1 ${isModern ? "text-xl font-bold" : "text-xl"}`} style={{ fontFamily }}>{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.text}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* ---------- GALERI ---------- */}
          {c.gallery.length > 0 && (
            <Section>
              <Heading>{t.gallery}</Heading>
              <div className={`grid grid-cols-2 ${isModern ? "gap-1" : "gap-3"}`}>
                {c.gallery.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={url}
                    alt={`Galeri ${i + 1}`}
                    className={
                      isModern
                        ? "aspect-square w-full rounded-none object-cover"
                        : isBotanical
                          ? "h-44 w-full rounded-3xl object-cover sm:h-56"
                          : "h-56 w-full rounded-t-[999px] rounded-b-2xl object-cover"
                    }
                    loading="lazy"
                  />
                ))}
              </div>
            </Section>
          )}

          {/* ---------- VIDEO (Fase C) ---------- */}
          {videoId && (
            <Section>
              <Heading>{t.videoTitle}</Heading>
              {layout === "klasik" ? (
                <div className="rounded-3xl border bg-white p-1.5" style={{ borderColor: hexA(primary, 0.45) }}>
                  <div className="overflow-hidden rounded-[1.35rem]">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                      title={t.videoTitle}
                      className="aspect-video w-full"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : (
                <div className={`overflow-hidden ${isModern ? "rounded-none" : "rounded-3xl shadow-sm"}`}>
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                    title={t.videoTitle}
                    className="aspect-video w-full"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </Section>
          )}

          {/* ---------- AMPLOP DIGITAL ---------- */}
          {c.bankAccounts.length > 0 && (
            <Section>
              <Heading>{t.envelope}</Heading>
              <div className="grid gap-4 sm:grid-cols-2">
                {c.bankAccounts.map((b, i) => (
                  <EventCard key={i}>
                    <p className={isModern ? "text-lg font-bold uppercase tracking-wide" : "text-lg"} style={{ fontFamily }}>{b.bank}</p>
                    <p className="mt-1 text-xl font-semibold tracking-wider">{b.number}</p>
                    <p className="text-sm text-stone-500">{t.holderPrefix} {b.holder}</p>
                    <CopyButton text={b.number} color={primary} className={isModern ? "rounded-none uppercase tracking-widest" : "rounded-full"} />
                  </EventCard>
                ))}
              </div>
            </Section>
          )}

          {/* ---------- RSVP & BUKU TAMU ---------- */}
          <Section>
            <Heading>{t.rsvpHeading}</Heading>
            {interactive ? (
              <RsvpForm slug={invitation.slug} color={primary} dict={t} variant={layout} displayFontFamily={fontFamily} />
            ) : (
              <p className="text-sm text-stone-500">{t.rsvpPreviewNote}</p>
            )}
            {rsvps.length > 0 && (
              <div className="mt-6 space-y-3 text-left">
                {rsvps.slice(0, 10).map((r, i) => (
                  <div key={i} className={`border border-stone-200 bg-white p-4 ${itemRadius}`}>
                    <p className="text-sm font-semibold">
                      {r.guestName}{" "}
                      <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500">
                        {r.attendanceStatus === "hadir" ? t.badgeAttending : r.attendanceStatus === "tidak_hadir" ? t.badgeNotAttending : t.badgeUndecided}
                      </span>
                    </p>
                    {r.message && <p className="mt-1 text-sm text-stone-600">{r.message}</p>}
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* ---------- PENUTUP / SHARE ---------- */}
          <Section className="pb-16">
            {!isModern && <Divider />}
            <p className={`max-w-xl leading-relaxed text-stone-600 ${isModern ? "" : "mx-auto"}`}>{t.closingText}</p>
            <p
              className={
                isModern
                  ? "mt-6 text-3xl font-extrabold uppercase tracking-tight"
                  : isBotanical
                    ? "mt-6 text-5xl leading-snug"
                    : "mt-6 text-3xl"
              }
              style={{ fontFamily, color: primary }}
            >
              {coupleTitle}
            </p>
            {interactive && (
              <a
                href={waShare}
                target="_blank"
                rel="noreferrer"
                className={`mt-8 inline-block bg-[#25D366] px-6 py-3 text-sm font-semibold text-white ${isModern ? "rounded-none uppercase tracking-widest" : "rounded-full"}`}
              >
                {t.shareWhatsapp}
              </a>
            )}
          </Section>
        </>
      )}

      {/* Fase C — tombol musik melayang (hanya setelah undangan dibuka) */}
      {opened && c.musicUrl && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicPlaying ? "Jeda musik latar" : "Putar musik latar"}
          aria-pressed={musicPlaying}
          className="fixed bottom-5 right-5 z-50 flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg"
          style={{ backgroundColor: primary }}
        >
          {musicPlaying ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 9v6h4l5 5V4L7 9H3z" />
              <path d="M16.5 8.6a4.5 4.5 0 0 1 0 6.8l-1-1.2a3 3 0 0 0 0-4.4l1-1.2z" />
              <path d="M18.8 5.8a8 8 0 0 1 0 12.4l-1-1.2a6.5 6.5 0 0 0 0-10l1-1.2z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 9v6h4l5 5V4L7 9H3z" />
              <path d="M16 8l6 8M22 8l-6 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
