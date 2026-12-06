import Link from "next/link";
import { Mark } from "@/components/Mark";
import { ScrollReveal } from "@/components/ScrollReveal";

function Ico({ name }: { name: string }) {
  const p = { className: "i", viewBox: "0 0 24 24", "aria-hidden": true as const };
  const icons: Record<string, React.ReactNode> = {
    up: <><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20"/></>,
    fl: <><path d="M13 2 4 14h7l-1 8 10-12h-7z"/></>,
    quiz: <><path d="M9 11l2 2 4-5"/><circle cx="12" cy="12" r="9"/></>,
    chat: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    chart: <><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20v-12"/></>,
  };
  return <svg {...p}>{icons[name] || <circle cx="12" cy="12" r="9" />}</svg>;
}

export default function Landing() {
  return (
    <main className="lp-page">
      <ScrollReveal />
      <header className="nav">
        <div className="nav-inner">
          <Link className="logo" href="/" aria-label="TanyaMateri beranda">
            <Mark size={44} id="nav" />
            <span>TanyaMateri</span>
          </Link>
          <nav className="r" aria-label="Navigasi utama">
            <Link className="cb w" href="/login" style={{ marginTop: 0 }}>Masuk</Link>
            <Link className="cb" href="/register" style={{ marginTop: 0 }}>Daftar gratis</Link>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy reveal">
          <span className="pill">Belajar jadi lebih santai</span>
          <h1>Ubah materi kuliah jadi <em>bahan belajar</em> yang bikin paham</h1>
          <p className="lead">Unggah PDF, PPT, DOCX, atau foto catatan. TanyaMateri membuat ringkasan, flashcard, dan kuis, lalu menjawab pertanyaanmu hanya dari materimu sendiri.</p>
          <div className="cta">
            <Link className="cb" href="/register">Mulai gratis</Link>
            <Link className="cb w" href="/login">Saya sudah punya akun</Link>
          </div>
          <div className="trust">
            <div><b>4 format</b><span>PDF, PPT, DOCX, foto</span></div>
            <div><b>3 mode</b><span>Ringkasan, flashcard, kuis</span></div>
            <div><b>1 tutor</b><span>Jawaban dari materimu</span></div>
          </div>
        </div>

        <div className="vis reveal" aria-hidden="true">
          <div className="vis-stage">
            <div className="bk" style={{ ["--c" as any]: "#D9534F", ["--d" as any]: "#A8362F", left: "2%", top: 96, transform: "rotate(-10deg) scale(1.4)" }}><span className="f">PDF</span><b>Basis Data</b></div>
            <div className="bk" style={{ ["--c" as any]: "#7966B3", ["--d" as any]: "#5B4B92", left: "34%", top: 28, transform: "rotate(4deg) scale(1.72)" }}><span className="f">PPT</span><b>Statistika</b></div>
            <div className="bk b3" style={{ ["--c" as any]: "#3F7CB8", ["--d" as any]: "#2D5E8E", right: "2%", left: "auto", top: 118, transform: "rotate(12deg) scale(1.38)" }}><span className="f">DOCX</span><b>Sistem Operasi</b></div>
            <div className="fl" style={{ left: "0%", bottom: 18, background: "var(--pul)" }}><small>Istilah</small>Kunci utama</div>
            <div className="fl" style={{ right: "2%", top: 6, color: "#1F6F64", background: "var(--tel)", animationDelay: "-2s" }}>✓ Jawabanmu tepat</div>
            <div className="fl" style={{ right: "0%", bottom: 24, animationDelay: "-3s" }}><small>Tutor</small>Jawaban hanya dari materimu</div>
          </div>
        </div>
      </section>

      <section className="lsec reveal">
        <div className="lsec-head">
          <h2>Semua yang kamu perlu untuk paham</h2>
          <p className="sub">Satu tempat untuk membaca, berlatih, dan bertanya.</p>
        </div>
        <div className="feat">
          <div className="fe reveal"><span className="ic" style={{ background: "var(--pu)" }}><Ico name="up" /></span><h3>Unggah apa saja</h3><p>PDF, slide, dokumen, foto papan tulis, atau tempel catatan langsung.</p></div>
          <div className="fe reveal"><span className="ic" style={{ background: "var(--co)" }}><Ico name="book" /></span><h3>Ringkasan rapi</h3><p>Materi panjang dipadatkan jadi topik yang mudah dibaca.</p></div>
          <div className="fe reveal"><span className="ic" style={{ background: "var(--te)" }}><Ico name="fl" /></span><h3>Flashcard otomatis</h3><p>Istilah penting jadi kartu yang bisa kamu balik dan ulang.</p></div>
          <div className="fe reveal"><span className="ic" style={{ background: "var(--ye)" }}><Ico name="quiz" /></span><h3>Kuis dengan penjelasan</h3><p>Salah jawab? Kamu dapat penjelasan sederhana dengan perumpamaan.</p></div>
          <div className="fe reveal"><span className="ic" style={{ background: "var(--sl)" }}><Ico name="chat" /></span><h3>Tanya tutor</h3><p>Jawaban hanya diambil dari materimu, lengkap dengan konteks sumbernya.</p></div>
          <div className="fe reveal"><span className="ic" style={{ background: "#8A6D5E" }}><Ico name="chart" /></span><h3>Pantau progres</h3><p>Lihat topik yang sudah dikuasai dan yang perlu diulang.</p></div>
        </div>
      </section>

      <section className="lsec reveal">
        <div className="lsec-head">
          <h2>Cukup tiga langkah</h2>
        </div>
        <div className="stps">
          <div className="reveal"><span>1</span><h3>Unggah materi</h3><p className="sub">Pilih file atau tempel catatanmu.</p></div>
          <div className="reveal"><span>2</span><h3>Pelajari</h3><p className="sub">Baca ringkasan dan balik flashcard.</p></div>
          <div className="reveal"><span>3</span><h3>Uji dirimu</h3><p className="sub">Kerjakan kuis dan lihat progresmu.</p></div>
        </div>
      </section>

      <section className="band reveal">
        <div className="band-inner">
          <h2>Siap belajar tanpa pusing?</h2>
          <p>Buat akun gratis dalam semenit.</p>
          <Link className="cb w" href="/register" style={{ marginTop: 18, display: "inline-flex" }}>Buat akun gratis</Link>
        </div>
      </section>

      <footer className="lf">© 2026 TanyaMateri. Dibuat untuk mahasiswa.</footer>
    </main>
  );
}
