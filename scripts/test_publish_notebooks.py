import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path

from PIL import Image

from publish_notebooks import page
from social_banner import render_banner


class Tags(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class BannerTests(unittest.TestCase):
    def test_share_metadata_and_theme_sources(self):
        title = 'Can a model explain "A & B"?'
        tags = Tags(page(title, "Build & debug", "", "/daily-run/", "test", title)).tags
        meta = {a.get("property", a.get("name")): a.get("content") for t, a in tags if t == "meta"}
        self.assertEqual(meta["og:title"], title)
        self.assertEqual(meta["twitter:card"], "summary_large_image")
        self.assertEqual(meta["og:image"], "https://nitya.github.io/daily-run/social/test-dark.png")
        self.assertEqual(meta["twitter:image"], meta["og:image"])
        self.assertTrue(any(t == "source" and a.get("srcset") == "/daily-run/social/test-dark.png" for t, a in tags))
        self.assertTrue(any(t == "img" and a.get("alt") == title for t, a in tags))

    def test_light_and_dark_images_have_social_dimensions_and_distinct_surfaces(self):
        entry = {"date": "2027-01-03", "question": "Why does the same prompt give different answers?", "technique": "Sampling controls"}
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


if __name__ == "__main__":
    unittest.main()
