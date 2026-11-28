// ---------------------------------------------------------------------------
// Util kalender (Fase B): tombol "Tambah ke Kalender" — tautan Google
// Calendar dan berkas .ics. Tanggal acara tersimpan sebagai "YYYY-MM-DD"
// dan jam sebagai teks bebas ala "08.00 – 10.00 WIB" (WIB = UTC+7).
// ---------------------------------------------------------------------------

/** Ekstrak jam mulai & selesai dari teks seperti "08.00 – 10.00 WIB". */
export function parseTimeRange(time: string): { start: string; end: string } | null {
  const matches = [...(time ?? "").matchAll(/(\d{1,2})[.:](\d{2})/g)];
  if (matches.length === 0) return null;
  const fmt = (m: RegExpMatchArray) =>
    `${m[1].padStart(2, "0")}:${m[2]}`;
  const start = fmt(matches[0]);
  const end = matches.length > 1 ? fmt(matches[1]) : "";
  return { start, end };
}

function addHours(hhmm: string, hours: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m + hours * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Gabungkan tanggal + jam WIB menjadi Date (UTC). */
export function eventDateTimeUTC(date: string, hhmm: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return null;
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h - 7, mi)); // WIB = UTC+7
}

function fmtUTC(dt: Date): string {
  return dt
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export interface CalendarEventInput {
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // teks jam bebas
  location: string;
  details: string;
}

function resolveRange(input: CalendarEventInput): { start: Date; end: Date } | null {
  const range = parseTimeRange(input.time) ?? { start: "09:00", end: "" };
  const start = eventDateTimeUTC(input.date, range.start);
  if (!start) return null;
  const end = range.end
    ? eventDateTimeUTC(input.date, range.end)
    : eventDateTimeUTC(input.date, addHours(range.start, 2));
  return { start, end: end ?? start };
}

export function googleCalendarUrl(input: CalendarEventInput): string | null {
  const r = resolveRange(input);
  if (!r) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${fmtUTC(r.start)}/${fmtUTC(r.end)}`,
    details: input.details,
    location: input.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeICS(text: string): string {
  return (text ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function buildICS(input: CalendarEventInput & { uid: string }): string | null {
  const r = resolveRange(input);
  if (!r) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UndanganKita//Undangan Digital//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.uid}`,
    `DTSTAMP:${fmtUTC(new Date())}`,
    `DTSTART:${fmtUTC(r.start)}`,
    `DTEND:${fmtUTC(r.end)}`,
    `SUMMARY:${escapeICS(input.title)}`,
    `LOCATION:${escapeICS(input.location)}`,
    `DESCRIPTION:${escapeICS(input.details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}
