import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "tools" / "capture_figcraft_references.py"
OUT = ROOT / "screenshots" / "figcraft-reference"
EXPECTED = [
    "component-strip-desktop.png",
    "upload-loading-desktop.png",
    "flash-back-desktop.png",
    "quiz-explain-desktop.png",
    "chat-overlay-desktop.png",
    "chat-typed-desktop.png",
    "chat-reply-desktop.png",
]


class FigcraftReferencesTest(unittest.TestCase):
    def test_capture_script_creates_all_nonempty_reference_pngs(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT)],
            cwd=str(ROOT),
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("OK 7", result.stdout)
        for name in EXPECTED:
            path = OUT / name
            self.assertTrue(path.exists(), f"missing reference: {name}")
            self.assertGreater(path.stat().st_size, 1000, f"empty reference: {name}")


if __name__ == "__main__":
    unittest.main()
