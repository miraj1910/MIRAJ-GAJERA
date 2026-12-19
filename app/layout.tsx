import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { SiteShell } from "@/components/site-shell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-mono",
  display: "swap"
});

const configuredSiteUrl = process.env.SITE_URL;
const metadataBase = configuredSiteUrl
  ? new URL(configuredSiteUrl)
  : new URL("http://localhost:3000");

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "Miraj Gajera | Software & Embedded Systems",
    template: "%s | Miraj Gajera"
  },
  description:
    "Personal portfolio for web technologies, embedded systems, and performance-focused engineering.",
  keywords: [
    "portfolio",
    "embedded systems",
    "software engineering",
    "hardware",
    "IoT",
    "low-level programming"
  ],
  authors: [{ name: "Miraj Gajera" }],
  openGraph: {
    title: "Miraj Gajera | Software & Embedded Systems",
    description:
      "Designing efficient systems for the real world through web technologies, embedded systems, and performance-focused engineering.",
    type: "website"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f5f0"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plexMono.variable}`}>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
