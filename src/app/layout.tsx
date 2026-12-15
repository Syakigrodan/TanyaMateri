import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SplashLoader } from "@/components/SplashLoader";

export const metadata: Metadata = {
  title: "TanyaMateri — Alat Bantu Belajar",
  description:
    "Ubah materi kuliah jadi ringkasan, kuis, flashcard, dan sesi tanya jawab berbasis materi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('tm-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}",
          }}
        />
        <ThemeProvider>
          <SplashLoader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
