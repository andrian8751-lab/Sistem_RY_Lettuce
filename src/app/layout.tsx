import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RY Lettuce — Sistem Rantai Pasok Sayuran Segar",
  description:
    "Platform SCM terintegrasi distribusi Selada Keriting (Lettuce) dan Kyuri untuk RY Lettuce Jakarta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[#f6f8f5] text-[#1a2b20]">{children}</body>
    </html>
  );
}
