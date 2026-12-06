import type { Metadata } from "next";
import "./globals.css";
import { SplashLoader } from "@/components/SplashLoader";

export const metadata: Metadata = {
  title: "TanyaMateri — Alat Bantu Belajar",
  description: "Ubah materi kuliah jadi ringkasan, kuis, flashcard, dan sesi tanya jawab berbasis materi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <SplashLoader />
        {children}
      </body>
    </html>
  );
}
