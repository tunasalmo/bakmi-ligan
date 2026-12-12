import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bakmie Ligan — Pemesanan",
  description: "Aplikasi pencatatan pesanan Bakmie Ligan.",
  applicationName: "Bakmie Ligan",
};

export const viewport: Viewport = {
  themeColor: "#F5EEE4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
