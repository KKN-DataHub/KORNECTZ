import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-thai",
});

export const viewport: Viewport = {
  themeColor: "#1b2a4a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "KORNECTZ Invest",
  description: "Global Portfolio, 2-Stage DDM Valuation, AI 5-Angle Stock Analyzer & Macro Radar",
  manifest: "/manifest.json?v=9",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KORNECTZ",
  },
  icons: {
    icon: [
      { url: "/icon-192.png?v=9", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png?v=9", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icon-192.png?v=9",
    apple: [{ url: "/apple-touch-icon.png?v=9", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-theme="sunrise" className={notoSansThai.variable}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
