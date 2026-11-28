"use client";

import { useState } from "react";
import type { Invitation, InvitationTemplate } from "@/lib/types";
import { formatDateID } from "@/lib/format";
import { googleCalendarUrl } from "@/lib/calendar";
import Countdown from "./Countdown";
import CopyButton from "./CopyButton";
import RsvpForm from "./RsvpForm";

// Renderer halaman undangan — dipakai untuk halaman publik DAN preview
// template/editor. Tema berasal dari design undangan + config template.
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
  const fontFamily =
    invitation.design.displayFont === "Great Vibes"
      ? "var(--font-greatvibes)"
      : invitation.design.displayFont === "Cormorant Garamond"
        ? "var(--font-cormorant)"
        : "var(--font-playfair)";
  const [opened, setOpened] = useState(!interactive);
  const countdownTarget = c.receptionDate || c.akadDate;
  const coupleTitle = `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`;
  const publicUrl = typeof window !== "undefined" ? window.location.href : "";
  const waShare = `https://wa.me/?text=${encodeURIComponent(
    `Undangan Pernikahan ${coupleTitle} — ${publicUrl}`
  )}`;

  const Section = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
    <section className={`mx-auto w-full max-w-2xl px-5 py-10 text-center ${className}`}>{children}</section>
  );
  const Heading = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mb-6 text-3xl sm:text-4xl" style={{ fontFamily, color: primary }}>
      {children}
    </h2>
  );

  return (
    <div style={{ backgroundColor: bg, color: template.config.textColor }} className="template-surface min-h-screen">
      {/* ---------- COVER ---------- */}
      {!opened ? (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 py-10 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-stone-500">Undangan Pernikahan</p>
          <h1 className="mt-6 text-5xl leading-tight sm:text-6xl" style={{ fontFamily, color: primary }}>
            {coupleTitle}
          </h1>
          {countdownTarget && <p className="mt-4 text-stone-600">{formatDateID(countdownTarget)}</p>}
          <div className="mt-10 rounded-2xl border border-stone-200 bg-white/80 px-6 py-5">
            <p className="text-sm text-stone-500">Kepada Yth. Bapak/Ibu/Saudara/i</p>
            <p className="mt-1 font-display text-lg font-semibold">{guestName || "Tamu Undangan"}</p>
            <button
              onClick={() => setOpened(true)}
              className="mt-4 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: primary }}
            >
              Buka Undangan
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ---------- PEMBUKA ---------- */}
          <Section>
            <p className="text-xs uppercase tracking-[0.3em] text-stone-500">The Wedding Of</p>
            <h1 className="mt-4 text-5xl leading-tight sm:text-6xl" style={{ fontFamily, color: primary }}>
              {coupleTitle}
            </h1>
            {countdownTarget && (
              <>
                <p className="mt-4 text-stone-600">{formatDateID(countdownTarget)}</p>
                <div className="mt-8">
                  <Countdown targetISO={countdownTarget} color={primary} />
                </div>
              </>
            )}
            <p className="mx-auto mt-8 max-w-xl leading-relaxed text-stone-600">{c.openingText}</p>
            {c.musicUrl && (
              <p className="mt-4 text-sm">
                <a href={c.musicUrl} target="_blank" rel="noreferrer" className="underline" style={{ color: primary }}>
                  Putar musik latar
                </a>
              </p>
            )}
          </Section>

          {/* ---------- MEMPELAI ---------- */}
          <Section>
            <Heading>Mempelai</Heading>
            <div className="grid gap-10 sm:grid-cols-2">
              {[
                { photo: c.groomPhoto, name: c.groomName, father: c.groomFather, mother: c.groomMother, label: "Mempelai Pria" },
                { photo: c.bridePhoto, name: c.brideName, father: c.brideFather, mother: c.brideMother, label: "Mempelai Wanita" },
              ].map((p, i) => (
                <div key={i}>
                  {p.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.photo} alt={p.name} className="mx-auto h-44 w-44 rounded-full object-cover shadow" />
                  ) : (
                    <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-full bg-stone-200 font-display text-4xl" style={{ color: primary }}>
                      {p.name?.charAt(0) || "?"}
                    </div>
                  )}
                  <p className="mt-4 text-xs uppercase tracking-widest text-stone-500">{p.label}</p>
                  <h3 className="mt-1 font-display text-2xl">{p.name || "-"}</h3>
                  <p className="mt-1 text-sm text-stone-500">
                    Putra/i dari {p.father || "-"} & {p.mother || "-"}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          {/* ---------- ACARA ---------- */}
          <Section>
            <Heading>Save The Date</Heading>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { kind: "akad" as const, title: "Akad Nikah", date: c.akadDate, time: c.akadTime, venue: c.akadVenue, address: c.akadAddress, maps: c.akadMapsUrl },
                { kind: "resepsi" as const, title: "Resepsi", date: c.receptionDate, time: c.receptionTime, venue: c.receptionVenue, address: c.receptionAddress, maps: c.receptionMapsUrl },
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
                return (
                <div key={i} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                  <h3 className="font-display text-xl" style={{ color: primary }}>{ev.title}</h3>
                  <p className="mt-3 font-medium">{ev.date ? formatDateID(ev.date) : "-"}</p>
                  <p className="text-sm text-stone-500">{ev.time}</p>
                  <p className="mt-3 font-medium">{ev.venue}</p>
                  <p className="text-sm text-stone-500">{ev.address}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {ev.maps && (
                      <a href={ev.maps} target="_blank" rel="noreferrer" className="inline-block rounded-full border px-4 py-2 text-sm font-medium" style={{ borderColor: primary, color: primary }}>
                        Lihat Lokasi (Google Maps)
                      </a>
                    )}
                    {gcal && (
                      <a href={gcal} target="_blank" rel="noreferrer" className="inline-block rounded-full border px-4 py-2 text-sm font-medium" style={{ borderColor: primary, color: primary }}>
                        Tambah ke Kalender
                      </a>
                    )}
                    {interactive && ev.date && (
                      <a href={`/api/invitations/by-slug/${invitation.slug}/calendar?event=${ev.kind}`} className="inline-block rounded-full border px-4 py-2 text-sm font-medium" style={{ borderColor: primary, color: primary }}>
                        Unduh .ics
                      </a>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </Section>

          {/* ---------- LOVE STORY ---------- */}
          {c.loveStory.length > 0 && (
            <Section>
              <Heading>Love Story</Heading>
              <div className="space-y-6 text-left">
                {c.loveStory.map((s, i) => (
                  <div key={i} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: primary }}>{s.date}</p>
                    <h3 className="mt-1 font-display text-xl">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.text}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* ---------- GALERI ---------- */}
          {c.gallery.length > 0 && (
            <Section>
              <Heading>Galeri</Heading>
              <div className="grid grid-cols-2 gap-3">
                {c.gallery.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={url} alt={`Galeri ${i + 1}`} className="h-44 w-full rounded-xl object-cover sm:h-56" loading="lazy" />
                ))}
              </div>
            </Section>
          )}

          {/* ---------- AMPLOP DIGITAL ---------- */}
          {c.bankAccounts.length > 0 && (
            <Section>
              <Heading>Amplop Digital</Heading>
              <div className="grid gap-4 sm:grid-cols-2">
                {c.bankAccounts.map((b, i) => (
                  <div key={i} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                    <p className="font-display text-lg">{b.bank}</p>
                    <p className="mt-1 text-xl font-semibold tracking-wider">{b.number}</p>
                    <p className="text-sm text-stone-500">a.n. {b.holder}</p>
                    <CopyButton text={b.number} color={primary} />
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* ---------- RSVP & BUKU TAMU ---------- */}
          <Section>
            <Heading>RSVP & Ucapan</Heading>
            {interactive ? (
              <RsvpForm slug={invitation.slug} color={primary} />
            ) : (
              <p className="text-sm text-stone-500">(Form RSVP aktif di halaman publik)</p>
            )}
            {rsvps.length > 0 && (
              <div className="mt-6 space-y-3 text-left">
                {rsvps.slice(0, 10).map((r, i) => (
                  <div key={i} className="rounded-xl border border-stone-200 bg-white p-4">
                    <p className="text-sm font-semibold">
                      {r.guestName}{" "}
                      <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500">
                        {r.attendanceStatus === "hadir" ? "Hadir" : r.attendanceStatus === "tidak_hadir" ? "Tidak Hadir" : "Ragu"}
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
            <p className="mx-auto max-w-xl leading-relaxed text-stone-600">
              Merupakan suatu kehormatan dan kebahagiaan bagi kami beserta keluarga apabila
              Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu kepada kedua mempelai.
            </p>
            <p className="mt-6 text-3xl" style={{ fontFamily, color: primary }}>{coupleTitle}</p>
            {interactive && (
              <a
                href={waShare}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-block rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white"
              >
                Bagikan via WhatsApp
              </a>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
