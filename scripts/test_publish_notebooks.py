import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path

from nbformat import v4
from PIL import Image, ImageDraw, ImageFont

from publish_notebooks import notebook_exporter, page
from social_banner import layout_question, render_banner, wrap_question


class Tags(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class BannerTests(unittest.TestCase):
    def test_title_rebalances_a_trailing_single_word(self):
        draw = ImageDraw.Draw(Image.new("RGB", (1, 1)))
        face = ImageFont.load_default(size=56)
        width = draw.textlength("How does tokenization", font=face)
        lines = wrap_question(draw, "How does tokenization work?", face, width, max_lines=3)
        self.assertEqual(lines, ("How does", "tokenization work?"))

    def test_three_word_title_stays_together_when_it_needs_to_shrink(self):
        draw = ImageDraw.Draw(Image.new("RGB", (1, 1)))
        question = "Why tokenize electroencephalograms?"
        face, line_height, lines = layout_question(draw, question)
        self.assertEqual(lines, (question,))
        self.assertLess(line_height, 66)
        self.assertLessEqual(draw.textlength(question, font=face), 780)

    def test_title_that_cannot_fit_needs_rewording(self):
        draw = ImageDraw.Draw(Image.new("RGB", (1, 1)))
        for question in ("Tokenization?", f"What is {'x' * 100}?"):
            with self.subTest(question=question), self.assertRaisesRegex(ValueError, "Shorten or rephrase"):
                layout_question(draw, question)

    def test_dark_banner_is_used_on_page_and_in_share_metadata(self):
        title = 'Can a model explain "A & B"?'
        tags = Tags(page(title, "Build & debug", "", "/daily-run/", "test", title)).tags
        meta = {a.get("property", a.get("name")): a.get("content") for t, a in tags if t == "meta"}
        self.assertEqual(meta["og:title"], title)
        self.assertEqual(meta["twitter:card"], "summary_large_image")
        self.assertEqual(meta["og:image"], "https://nitya.github.io/daily-run/social/test-dark.png")
        self.assertEqual(meta["twitter:image"], meta["og:image"])
        banner = next(a for t, a in tags if t == "img" and a.get("class") == "solution-banner")
        self.assertEqual(banner["src"], "/daily-run/social/test-dark.png")
        self.assertEqual(banner["alt"], title)
        self.assertFalse(any(t == "source" for t, _ in tags))

    def test_light_and_dark_images_have_social_dimensions_and_distinct_surfaces(self):
        entry = {
            "date": "2027-01-03",
            "question": "Why does the same prompt give different answers?",
            "technique": "Sampling controls",
            "bannerQuip": "I asked for a hot take. The model turned up the temperature.",
        }
        with tempfile.TemporaryDirectory() as folder:
            colors = []
            for dark in (False, True):
                path = Path(folder) / f"{dark}.png"
                render_banner(entry, 3, path, dark=dark)
                with Image.open(path) as image:
                    self.assertEqual(image.size, (1200, 630))
                    self.assertEqual(image.mode, "RGB")
                    colors.append(image.getpixel((40, 500)))
            self.assertNotEqual(*colors)

    def test_warm_up_uses_its_own_canonical_url_without_notebook_instructions(self):
        source = page("Can a model build an app?", "MAI", "", "/daily-run/?d=2026-12-21",
                      "warm-up-01-mai", "MAI banner", warm_up=True)
        tags = Tags(source).tags
        canonical = next(a["href"] for t, a in tags if t == "link" and a.get("rel") == "canonical")
        self.assertEqual(canonical, "https://nitya.github.io/daily-run/warm-ups/warm-up-01-mai.html")
        self.assertTrue(any(t == "a" and a.get("href") == "/daily-run/?d=2026-12-21" for t, a in tags))
        shortcut = next(a for t, a in tags if t == "a" and a.get("class") == "calendar-shortcut")
        self.assertEqual(shortcut["href"], "/daily-run/calendar/?d=2026-12-21")
        self.assertEqual(shortcut["aria-label"], "Browse published posts by month or year")
        self.assertNotIn("Run it yourself", source)

    def test_notebooks_and_warm_ups_have_one_site_footer(self):
        for warm_up in (False, True):
            with self.subTest(warm_up=warm_up):
                source = page("A question", "", "", "/daily-run/", "test", "", warm_up=warm_up)
                tags = Tags(source).tags
                self.assertEqual([a.get("class") for t, a in tags if t == "footer"], ["site-footer"])
                self.assertIn("Built with ❤️ by", source)
                self.assertTrue(any(t == "a" and a.get("href") == "https://www.linkedin.com/in/nityan/" for t, a in tags))
                self.assertEqual("Run it yourself" in source, not warm_up)


class NotebookExportTests(unittest.TestCase):
    def test_saved_output_label_only_appears_for_cells_with_outputs(self):
            notebook = v4.new_notebook(cells=[
                v4.new_code_cell("print('saved')", outputs=[v4.new_output("stream", name="stdout", text="saved\n")]),
                v4.new_code_cell("print('not run yet')"),
            ])
            body, _ = notebook_exporter().from_notebook_node(notebook)
            tags = Tags(body).tags
            self.assertEqual(sum(a.get("class") == "notebook-output-label" for _, a in tags), 1)
            self.assertTrue(any(a.get("class") == "output_wrapper" for _, a in tags))


if __name__ == "__main__":
    unittest.main()
