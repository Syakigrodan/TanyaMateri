import re
import unittest
from pathlib import Path

HTML = Path(__file__).resolve().parents[1] / "index.html"
TEXT = HTML.read_text(encoding="utf-8")


class LogoMarkTest(unittest.TestCase):
    def test_spark_symbol_removed(self):
        self.assertNotIn('id="spark"', TEXT)
        self.assertNotIn('href="#spark"', TEXT)

    def test_tm_mark_symbol_has_c1_colors_and_three_white_lines(self):
        symbol = re.search(r'<symbol id="tm-mark".*?</symbol>', TEXT, re.S)
        self.assertIsNotNone(symbol)
        body = symbol.group(0)
        for color in ("#7966B3", "#D94B42", "#A8362F"):
            self.assertIn(color, body)
        self.assertEqual(len(re.findall(r'fill="#fff"', body)), 3)
        self.assertNotIn("MATERI", body)

    def test_all_three_logos_use_tm_mark(self):
        self.assertEqual(TEXT.count('<use href="#tm-mark"/>'), 3)

    def test_logo_tiles_are_transparent(self):
        for selector in (".logo .big", ".lg .big"):
            rule = re.search(re.escape(selector) + r"\{([^}]*)\}", TEXT)
            self.assertIsNotNone(rule)
            self.assertIn("background:transparent", rule.group(1))
            self.assertIn("box-shadow:none", rule.group(1))

    def test_header_wordmark_retained(self):
        self.assertIn('class="logo"', TEXT)
        self.assertIn(">TanyaMateri</div>", TEXT)


if __name__ == "__main__":
    unittest.main()
