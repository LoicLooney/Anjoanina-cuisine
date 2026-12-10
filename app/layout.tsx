import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";

const titre = Fraunces({
  subsets: ["latin"],
  variable: "--police-titre",
  display: "swap",
  axes: ["opsz", "SOFT"],
});
const texte = Figtree({ subsets: ["latin"], variable: "--police-texte", display: "swap" });

function urlDuSite(): URL {
  const brute =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000";
  return new URL(brute);
}

export const metadata: Metadata = {
  metadataBase: urlDuSite(),
  title: "Anjoanina'cuisine",
  description: "Sandwich composé à votre goût et jus maison, livrés.",
};

export const viewport: Viewport = {
  themeColor: "#f5efe6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${titre.variable} ${texte.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
