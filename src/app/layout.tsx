import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

const siteUrl = "https://repolenstwo.vercel.app";
const siteDescription =
  "Explore repository architecture, trace dependencies and assess code quality across JavaScript, TypeScript, Python, Java, Go and Rust with RepoLens.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RepoLens — Codebase Intelligence & Architecture Analysis",
    template: "%s | RepoLens",
  },
  description: siteDescription,
  applicationName: "RepoLens",
  keywords: [
    "codebase intelligence", "repository analysis", "software architecture",
    "dependency graph", "code quality", "GitHub analysis", "TypeScript",
    "Python", "Java", "Go", "Rust",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "RepoLens",
    title: "RepoLens — Understand the structure behind your code",
    description: siteDescription,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RepoLens codebase intelligence dashboard" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RepoLens — Codebase Intelligence",
    description: siteDescription,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#171d28",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body><I18nProvider>{children}</I18nProvider></body>
    </html>
  );
}
