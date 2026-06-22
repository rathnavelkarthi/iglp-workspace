import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";
import { getAppUrl } from "@/lib/url";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LAMS Workspace",
    template: "%s · LAMS Workspace",
  },
  description:
    "Internal workspace for the LAMS team — attendance, weekly tasks, and deliverables in one place.",
  metadataBase: new URL(getAppUrl()),

  // PWA / install prompt metadata
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "LAMS",
    statusBarStyle: "black-translucent",
    startupImage: [],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: "/icons/icon.svg",
  },
  formatDetection: {
    telephone: false,
  },
};

// Viewport export controls <meta name="viewport"> and theme-color
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  // Allow user scaling for accessibility, but prevent accidental zoom on input focus
  userScalable: true,
  // Extend content under the notch / Dynamic Island
  viewportFit: "cover",
  // Matches the glass-header / glass-sidebar background
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#071e3d" },
    { media: "(prefers-color-scheme: dark)", color: "#071e3d" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Mobile browser chrome colour — matches the dark navy header */}
        <meta name="mobile-web-app-capable" content="yes" />
        {/* Prevent iOS from auto-linking phone numbers / dates in content */}
        <meta
          name="format-detection"
          content="telephone=no, date=no, email=no, address=no"
        />
      </head>
      <body className="min-h-full flex flex-col text-[var(--color-ink)]">
        {children}
        <PwaRegister />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--color-surface)",
              color: "var(--color-ink)",
              border: "1px solid var(--color-border)",
            },
          }}
        />
      </body>
    </html>
  );
}
