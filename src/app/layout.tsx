import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BrandDefs } from "@/components/Logo";
import { themeScript } from "@/components/ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Thandiza — the AI service desk",
  description:
    "Thandiza is an AI-first IT service desk. Nzeru, our AI agent, triages every ticket in seconds, so your team fixes things instead of sorting them.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Thandiza", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#07080f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="dark"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <BrandDefs />
        {children}
      </body>
    </html>
  );
}
