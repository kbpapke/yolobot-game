import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YOLOBOT — Solana Spin-to-Win",
  description: "Bet SOL, spin the wheel, take the pot. Every round is 1 minute.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="scanlines bg-dark-bg min-h-screen">
        {children}
      </body>
    </html>
  );
}
