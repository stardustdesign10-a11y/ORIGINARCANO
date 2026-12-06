import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const serif = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin.woff2", weight: "500 700" },
    { path: "./fonts/cormorant-garamond-italic-latin.woff2", weight: "500 700", style: "italic" },
  ],
  display: "swap",
  variable: "--serif",
});
const mono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-400-latin.woff2", weight: "400" },
    { path: "./fonts/ibm-plex-mono-500-latin.woff2", weight: "500" },
  ],
  display: "swap",
  variable: "--mono",
});

export const metadata: Metadata = {
  title: { default: "ARCANO", template: "%s · ARCANO" },
  description: "ARCANO — roupa como símbolo. Em breve.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
