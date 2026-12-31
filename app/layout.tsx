import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: process.env.PD_NAME ?? "PD Állománykezelő",
  description: "Állomány, rangok és pontrendszer kezelése",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <body>{children}</body>
    </html>
  );
}
