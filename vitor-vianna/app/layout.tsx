import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { site } from "@/content";
import { asset } from "@/lib/asset";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: site.titulo,
  description: site.descricao,
  openGraph: {
    title: site.titulo,
    description: site.descricao,
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${inter.variable} antialiased`}>
      <head>
        {/* Quadro 001 do átomo aparece na hora */}
        <link rel="preload" as="image" href={asset("/atomo/frame-001.webp")} fetchPriority="high" />
      </head>
      <body className="min-h-svh bg-white">{children}</body>
    </html>
  );
}
