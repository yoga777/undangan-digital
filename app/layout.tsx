import type { Metadata } from "next";
import ConfirmProvider from "@/components/ConfirmProvider";
import Logo from "@/components/Logo";
import Navbar from "@/components/Navbar";
import SiteChrome from "@/components/SiteChrome";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://undangankita.yogalab.my.id"),
  title: "UndanganKita — Platform Undangan Pernikahan Digital",
  description:
    "Buat undangan pernikahan digital sendiri: pilih template, aktifkan paket, kustomisasi, dan bagikan ke tamu.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://undangankita.yogalab.my.id",
    siteName: "UndanganKita",
    title: "UndanganKita — Platform Undangan Pernikahan Digital",
    description:
      "Pilih template, isi data, bagikan ke tamu. Coba gratis — bayar hanya saat siap diaktifkan.",
  },
  twitter: {
    card: "summary_large_image",
    title: "UndanganKita — Platform Undangan Pernikahan Digital",
    description:
      "Pilih template, isi data, bagikan ke tamu. Coba gratis — bayar hanya saat siap diaktifkan.",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/logo.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon.svg",
    apple: "/logo.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(){try{if(localStorage.getItem('undangan-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}})();" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Dancing+Script:wght@500;600;700&family=Great+Vibes&family=Inter:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Poppins:wght@400;500;600&family=Quicksand:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">
        <ConfirmProvider>
        <SiteChrome
          navbar={<Navbar />}
          footer={
            <footer className="mt-16 border-t border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-stone-500">
                <div className="flex justify-center">
                  <Logo size={26} textClassName="font-display text-lg text-ink" />
                </div>
                <p className="mt-1">Platform undangan pernikahan digital — buat, kustomisasi, bagikan.</p>
                <p className="mt-3 text-xs">© {new Date().getFullYear()} UndanganKita. MVP Demo Fase 1+2.</p>
              </div>
            </footer>
          }
        >
          <main>{children}</main>
        </SiteChrome>
        </ConfirmProvider>
      </body>
    </html>
  );
}
