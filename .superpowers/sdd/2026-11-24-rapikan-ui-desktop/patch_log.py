"""Tambah entri Hallmark terbaru di awal log.json."""
import json
from pathlib import Path

path = Path(r"C:\Users\Legion\tanyamateri-prototype\.hallmark\log.json")
data = json.loads(path.read_text(encoding="utf-8-sig"))

entry = {
    "scope": "app",
    "shape": "app screen",
    "theme": "lembut (custom, by request)",
    "genre": "playful",
    "axes": "light/rounded-sans/warm",
    "hero": "workspace desktop penuh dengan kartu materi membesar",
    "nav": "rail kiri enam item termasuk Beranda; tutor drawer di ≤1100px; bottom nav di ≤760px",
    "footer": "tersembunyi dalam shell; catatan data contoh di konten",
    "imagery": "none, UI prototype",
    "photos": [],
    "entry": "12 HTML screens plus tokens.css, base.css, app.css, app.js",
    "fingerprint": "fluid-shell/auto-fit-grid/six-item-rail/standard-tutor-panel/sample-progression",
    "sections": [
        "gallery", "login", "beranda", "unggah", "ringkasan", "flashcard",
        "kuis", "reteach", "tutor", "pustaka", "empty", "progres",
    ],
    "signature": "kartu penjelasan ulang tiga langkah",
    "waived": ["39b"],
    "prompt": "rapihkan semua ui nya, desktop gedein, mobile rapihin, menu dan fitur dibenerkan",
    "date": "2026-11-24",
    "mode": "refinement",
    "depth": "full",
    "reference": "docs/superpowers/specs/2026-11-24-rapikan-ui-desktop-design.md",
    "verification": "sloplint 0 FAIL / 0 REFLEX / 0 WARN / 1 DISMISSED (F3); verify.py 12 HTML pass; layout_audit clean; visual_check 36 screenshots at 1280/1920/390/360 px, all interactions pass",
    "review": "native inline execution, per-task RED→GREEN tests",
}
data.insert(0, entry)
path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("entries:", len(data))
