export type Role = "admin" | "user";
export type InvitationStatus =
  | "draft" // Fase A: draft gratis (coba dulu) — bisa diedit, belum bisa publik
  | "pending_payment"
  | "active"
  | "expired"
  | "suspended"
  | "archived";
export type OrderStatus =
  | "pending"
  | "awaiting_confirmation" // QRIS manual: pembeli mengaku sudah bayar, menunggu admin "Tandai Lunas"
  | "paid"
  | "failed"
  | "expired"
  | "refunded"
  | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string; // scrypt: salt:hash (hex) — lihat lib/auth.ts
  role: Role;
  // "suspended" = dinonaktifkan admin (tidak bisa login); "deleted" = soft-delete.
  status: "active" | "inactive" | "suspended" | "deleted";
  emailVerified: boolean; // true untuk seed & akun Google; false sampai tautan verifikasi dibuka
  verifyToken: string | null;
  verifyTokenExpiresAt: string | null; // ISO; token berlaku 24 jam
  createdAt: string;
}

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
}

export interface TemplateCategory {
  id: string;
  name: string;
  description: string;
  status: "active" | "inactive";
}

// Gaya layout undangan — tiap layout adalah struktur & karakter visual yang
// berbeda nyata (bukan sekadar warna): klasik = serif anggun rata tengah
// berornamen, modern = sans tegas rata kiri hairline, botanikal = script
// lembut dengan ornamen daun.
export type TemplateLayout = "klasik" | "modern" | "botanikal";

export interface TemplateConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  displayFont: "Playfair Display" | "Cormorant Garamond" | "Great Vibes" | "Montserrat" | "Dancing Script";
  // Font teks isi undangan (nama font Google Fonts, mis. "Poppins").
  bodyFont: string;
  layout: TemplateLayout;
  accentLabel: string;
}

export interface InvitationTemplate {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  thumbnail: string;
  features: string[];
  config: TemplateConfig;
  status: "published" | "draft" | "archived";
  createdAt: string;
}

export interface Package {
  id: string;
  name: string;
  description: string;
  durationDays: number;
  price: number;
  features: string[];
  status: "active" | "inactive";
}

export interface OrderItem {
  id: string;
  orderId: string;
  templateId: string | null;
  packageId: string;
  price: number;
  durationDays: number;
  kind: "new" | "extension" | "activation";
  invitationId: string | null; // untuk perpanjangan & aktivasi draft
}

export interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  subtotal: number;
  total: number;
  status: OrderStatus;
  expiredAt: string;
  paidAt: string | null;
  activatedAt: string | null; // penanda idempotensi aktivasi
  createdAt: string;
  items: OrderItem[];
}

export interface Payment {
  id: string;
  orderId: string;
  paymentMethod: string;
  paymentGateway: string; // "midtrans" | "demo"
  externalReference: string | null; // Midtrans transaction_id / snap token
  snapToken: string | null; // token Snap.js untuk pembayaran via popup; null di mode demo
  snapRedirectUrl: string | null; // URL vtweb cadangan bila snap.js gagal dimuat
  proofImage?: string | null; // bukti transfer (data URL JPEG) untuk pembayaran QRIS manual
  proofUploadedAt?: string | null; // kapan bukti terakhir diunggah pembeli
  amount: number;
  status: "pending" | "paid" | "failed" | "expired";
  paidAt: string | null;
  paymentResponse: unknown;
  createdAt: string;
}

export interface LoveStoryItem {
  title: string;
  date: string;
  text: string;
}

export interface BankAccount {
  bank: string;
  number: string;
  holder: string;
}

export interface InvitationContent {
  groomName: string;
  groomNickname: string;
  groomFather: string;
  groomMother: string;
  groomPhoto: string;
  brideName: string;
  brideNickname: string;
  brideFather: string;
  brideMother: string;
  bridePhoto: string;
  openingText: string;
  akadDate: string; // ISO date
  akadTime: string;
  akadVenue: string;
  akadAddress: string;
  akadMapsUrl: string;
  receptionDate: string;
  receptionTime: string;
  receptionVenue: string;
  receptionAddress: string;
  receptionMapsUrl: string;
  loveStory: LoveStoryItem[];
  gallery: string[];
  musicUrl: string;
  // Fase C — video YouTube di undangan & request lagu ke admin.
  youtubeUrl: string;
  musicRequest: string;
  bankAccounts: BankAccount[];
}

export type InvitationLanguage = "id" | "en" | "ms";

export interface InvitationDesign {
  primaryColor: string;
  displayFont: TemplateConfig["displayFont"];
  // Fase C — bahasa halaman undangan publik (Indonesia/Inggris/Melayu).
  language: InvitationLanguage;
}

export interface Invitation {
  id: string;
  userId: string;
  templateId: string;
  orderItemId: string | null;
  name: string;
  slug: string;
  status: InvitationStatus;
  published: boolean;
  startedAt: string | null;
  expiredAt: string | null;
  // Fase B — PIN privat (null = tanpa PIN) & mode ucapan terima kasih.
  pin: string | null;
  thankYouEnabled: boolean;
  thankYouMessage: string;
  thankYouPhoto: string;
  content: InvitationContent;
  design: InvitationDesign;
  createdAt: string;
  updatedAt: string;
}

export interface Rsvp {
  id: string;
  invitationId: string;
  guestName: string;
  attendanceStatus: "hadir" | "tidak_hadir" | "ragu";
  guestCount: number;
  message: string;
  createdAt: string;
}

export interface GuestbookEntry {
  id: string;
  invitationId: string;
  guestName: string;
  message: string;
  status: "visible" | "hidden";
  createdAt: string;
}

// Fase B — catatan tamu membuka halaman publik undangan (lacak pembuka).
export interface GuestView {
  id: string;
  invitationId: string;
  guestName: string | null; // dari parameter ?to= pada tautan tamu
  userAgent: string;
  createdAt: string;
}

// Fase C — tamu terdaftar untuk QR check-in & layar sapa.
export interface InvitationGuest {
  id: string;
  invitationId: string;
  name: string;
  group: string;
  code: string; // 6 karakter kapital unik per undangan
  checkedInAt: string | null;
  createdAt: string;
}

export interface InvitationExtension {
  id: string;
  invitationId: string;
  orderId: string;
  previousExpiredAt: string | null;
  newExpiredAt: string;
  durationDays: number;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string | null;
  action: string;
  module: string;
  referenceId: string | null;
  description: string;
  createdAt: string;
}

export interface DB {
  users: User[];
  sessions: Session[];
  categories: TemplateCategory[];
  templates: InvitationTemplate[];
  packages: Package[];
  orders: Order[];
  payments: Payment[];
  invitations: Invitation[];
  rsvps: Rsvp[];
  guestbooks: GuestbookEntry[];
  guestViews: GuestView[];
  guests: InvitationGuest[];
  extensions: InvitationExtension[];
  activityLogs: ActivityLog[];
  settings: Record<string, string>;
}
