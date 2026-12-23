import type { Metadata, Viewport } from "next";
import { Amiri, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import PWAInstall from "./components/PWAInstall";
import { SiteMediaProvider } from "./components/SiteMediaProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const amiri = Amiri({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Madrasa Majmaul Bahrain Bijol | Islamic & Modern Education",
  description:
    "Official website of Madrasa Majmaul Bahrain Bijol (Katihar, Bihar) — providing authentic Islamic education (Nazrah, Hifz-ul-Quran, Darse Nizami) together with modern academic learning.",
  keywords: [
    "Madrasa Majmaul Bahrain Bijol",
    "Madrasa Bijol Katihar",
    "Islamic Education Bihar",
    "Hifz ul Quran Katihar",
    "Darse Nizami Bihar",
    "Madrasa Admission 2026",
  ],
  openGraph: {
    title: "Madrasa Majmaul Bahrain Bijol | Islamic & Modern Education",
    description:
      "Authentic Islamic education together with modern academic learning in Bijol, Katihar, Bihar.",
    type: "website",
    locale: "en_IN",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/pwa-icon.svg", type: "image/svg+xml" }],
    shortcut: "/pwa-icon.svg",
    apple: "/pwa-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MMBB Madrasa",
  },
};

export const viewport: Viewport = {
  themeColor: "#064e3b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      dir="ltr"
      className={`${plusJakarta.variable} ${geistMono.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#fcfcf9] text-slate-900 overflow-x-hidden">
        <SiteMediaProvider>
          {children}
          <PWAInstall />
        </SiteMediaProvider>
      </body>
    </html>
  );
}
