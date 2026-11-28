import type { InvitationLanguage } from "./types";

// Fase C — Kamus string halaman undangan publik (Indonesia / Inggris /
// Melayu). Bahasa awal berasal dari design.language; tamu dapat berganti
// bahasa lewat pemilih kecil di halaman terbuka.
export interface InvitationDict {
  coverLabel: string;
  addressedTo: string;
  guestFallback: string;
  openButton: string;
  theWeddingOf: string;
  coupleHeading: string;
  groomLabel: string;
  brideLabel: string;
  childOf: string;
  saveTheDate: string;
  akadTitle: string;
  receptionTitle: string;
  mapsButton: string;
  calendarButton: string;
  icsButton: string;
  loveStory: string;
  gallery: string;
  videoTitle: string;
  envelope: string;
  holderPrefix: string;
  rsvpHeading: string;
  rsvpPreviewNote: string;
  badgeAttending: string;
  badgeNotAttending: string;
  badgeUndecided: string;
  closingText: string;
  shareWhatsapp: string;
  countdown: [string, string, string, string]; // hari, jam, menit, detik
  // Form RSVP
  formName: string;
  formNamePlaceholder: string;
  formAttendance: string;
  formAttendYes: string;
  formAttendNo: string;
  formAttendMaybe: string;
  formGuestCount: string;
  formMessage: string;
  formMessagePlaceholder: string;
  formSubmit: string;
  formThankYouTitle: string; // gunakan {name}
  formThankYouText: string;
  formErrorFallback: string;
}

export const INVITATION_DICTS: Record<InvitationLanguage, InvitationDict> = {
  id: {
    coverLabel: "Undangan Pernikahan",
    addressedTo: "Kepada Yth. Bapak/Ibu/Saudara/i",
    guestFallback: "Tamu Undangan",
    openButton: "Buka Undangan",
    theWeddingOf: "The Wedding Of",
    coupleHeading: "Mempelai",
    groomLabel: "Mempelai Pria",
    brideLabel: "Mempelai Wanita",
    childOf: "Putra/i dari",
    saveTheDate: "Save The Date",
    akadTitle: "Akad Nikah",
    receptionTitle: "Resepsi",
    mapsButton: "Lihat Lokasi (Google Maps)",
    calendarButton: "Tambah ke Kalender",
    icsButton: "Unduh .ics",
    loveStory: "Love Story",
    gallery: "Galeri",
    videoTitle: "Video Kami",
    envelope: "Amplop Digital",
    holderPrefix: "a.n.",
    rsvpHeading: "RSVP & Ucapan",
    rsvpPreviewNote: "(Form RSVP aktif di halaman publik)",
    badgeAttending: "Hadir",
    badgeNotAttending: "Tidak Hadir",
    badgeUndecided: "Ragu",
    closingText:
      "Merupakan suatu kehormatan dan kebahagiaan bagi kami beserta keluarga apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu kepada kedua mempelai.",
    shareWhatsapp: "Bagikan via WhatsApp",
    countdown: ["Hari", "Jam", "Menit", "Detik"],
    formName: "Nama",
    formNamePlaceholder: "Nama Anda",
    formAttendance: "Kehadiran",
    formAttendYes: "Hadir",
    formAttendNo: "Tidak Hadir",
    formAttendMaybe: "Masih Ragu",
    formGuestCount: "Jumlah Tamu",
    formMessage: "Ucapan & Doa",
    formMessagePlaceholder: "Tulis ucapan untuk kedua mempelai...",
    formSubmit: "Kirim RSVP & Ucapan",
    formThankYouTitle: "Terima kasih, {name}!",
    formThankYouText: "Konfirmasi kehadiran dan ucapan Anda sudah kami terima.",
    formErrorFallback: "Gagal mengirim. Coba lagi.",
  },
  en: {
    coverLabel: "Wedding Invitation",
    addressedTo: "Dear Mr./Mrs./Ms.",
    guestFallback: "Dear Guest",
    openButton: "Open Invitation",
    theWeddingOf: "The Wedding Of",
    coupleHeading: "The Bride & Groom",
    groomLabel: "The Groom",
    brideLabel: "The Bride",
    childOf: "Son/Daughter of",
    saveTheDate: "Save The Date",
    akadTitle: "Wedding Ceremony",
    receptionTitle: "Reception",
    mapsButton: "View Location (Google Maps)",
    calendarButton: "Add to Calendar",
    icsButton: "Download .ics",
    loveStory: "Love Story",
    gallery: "Gallery",
    videoTitle: "Our Video",
    envelope: "Digital Gift",
    holderPrefix: "Acc.",
    rsvpHeading: "RSVP & Wishes",
    rsvpPreviewNote: "(The RSVP form is active on the public page)",
    badgeAttending: "Attending",
    badgeNotAttending: "Not Attending",
    badgeUndecided: "Undecided",
    closingText:
      "It would be an honour and a joy for us and our families if you could join us and give your blessings to the bride and groom.",
    shareWhatsapp: "Share via WhatsApp",
    countdown: ["Days", "Hours", "Minutes", "Seconds"],
    formName: "Name",
    formNamePlaceholder: "Your name",
    formAttendance: "Attendance",
    formAttendYes: "Attending",
    formAttendNo: "Not Attending",
    formAttendMaybe: "Still Unsure",
    formGuestCount: "Number of Guests",
    formMessage: "Wishes & Prayers",
    formMessagePlaceholder: "Write your wishes for the couple...",
    formSubmit: "Send RSVP & Wishes",
    formThankYouTitle: "Thank you, {name}!",
    formThankYouText: "We have received your RSVP and wishes.",
    formErrorFallback: "Failed to send. Please try again.",
  },
  ms: {
    coverLabel: "Jemputan Perkahwinan",
    addressedTo: "Kepada Yth. Encik/Puan/Saudara/i",
    guestFallback: "Tetamu Jemputan",
    openButton: "Buka Jemputan",
    theWeddingOf: "The Wedding Of",
    coupleHeading: "Mempelai",
    groomLabel: "Pengantin Lelaki",
    brideLabel: "Pengantin Perempuan",
    childOf: "Anak kepada",
    saveTheDate: "Save The Date",
    akadTitle: "Majlis Akad Nikah",
    receptionTitle: "Majlis Resepsi",
    mapsButton: "Lihat Lokasi (Google Maps)",
    calendarButton: "Tambah ke Kalendar",
    icsButton: "Muat Turun .ics",
    loveStory: "Kisah Cinta",
    gallery: "Galeri",
    videoTitle: "Video Kami",
    envelope: "Amplop Digital",
    holderPrefix: "a.n.",
    rsvpHeading: "RSVP & Ucapan",
    rsvpPreviewNote: "(Borang RSVP aktif di halaman awam)",
    badgeAttending: "Hadir",
    badgeNotAttending: "Tidak Hadir",
    badgeUndecided: "Belum Pasti",
    closingText:
      "Merupakan satu penghormatan dan kebahagiaan bagi kami sekeluarga sekiranya Encik/Puan/Saudara/i sudi hadir dan memberikan doa restu kepada kedua mempelai.",
    shareWhatsapp: "Kongsi via WhatsApp",
    countdown: ["Hari", "Jam", "Minit", "Saat"],
    formName: "Nama",
    formNamePlaceholder: "Nama Anda",
    formAttendance: "Kehadiran",
    formAttendYes: "Hadir",
    formAttendNo: "Tidak Hadir",
    formAttendMaybe: "Belum Pasti",
    formGuestCount: "Bilangan Tetamu",
    formMessage: "Ucapan & Doa",
    formMessagePlaceholder: "Tulis ucapan untuk kedua mempelai...",
    formSubmit: "Hantar RSVP & Ucapan",
    formThankYouTitle: "Terima kasih, {name}!",
    formThankYouText: "Pengesahan kehadiran dan ucapan anda telah kami terima.",
    formErrorFallback: "Gagal menghantar. Cuba lagi.",
  },
};

export function getDict(lang: InvitationLanguage | undefined | null): InvitationDict {
  return INVITATION_DICTS[lang ?? "id"] ?? INVITATION_DICTS.id;
}

// Format tanggal mengikuti bahasa undangan (id-ID / en-GB / ms-MY).
export function formatDateForLang(
  iso: string | null | undefined,
  lang: InvitationLanguage | undefined | null
): string {
  if (!iso) return "-";
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  if (isNaN(d.getTime())) return iso;
  const locale = lang === "en" ? "en-GB" : lang === "ms" ? "ms-MY" : "id-ID";
  return d.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Ekstrak ID video dari berbagai bentuk URL YouTube; null bila tidak valid.
export function youtubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  const s = url.trim();
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{6,})/,
    /youtu\.be\/([A-Za-z0-9_-]{6,})/,
    /\/shorts\/([A-Za-z0-9_-]{6,})/,
    /\/embed\/([A-Za-z0-9_-]{6,})/,
    /\/live\/([A-Za-z0-9_-]{6,})/,
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s; // ID mentah
  return null;
}
