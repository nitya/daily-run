"""Render calendar-style, 1200x630 social images without running notebook code."""
from __future__ import annotations

from datetime import date
from functools import cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size: int, *, display: bool = False):
    candidates = (
        ["/System/Library/Fonts/Supplemental/Arial Bold.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
        if display else
        ["/System/Library/Fonts/Supplemental/Arial.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    )
    for candidate in candidates:
        if Path(candidate).is_file():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default(size=size)


def wrap_question(draw, question, face, width, max_lines):
    words = question.split()

    @cache
    def fit(start, remaining):
        if start == len(words):
            return (0, 0, ())
        if not remaining:
            return None

        # Prefer fewer lines, then balance their widths.
        best = None
        for end in range(start + 2, len(words) + 1):
            line = " ".join(words[start:end])
            length = draw.textlength(line, font=face)
            if length > width:
                break
            tail = fit(end, remaining - 1)
            if tail is not None:
                count, slack, lines = tail
                candidate = (count + 1, slack + (width - length) ** 2, (line, *lines))
                if best is None or candidate[:2] < best[:2]:
                    best = candidate
        return best

    result = fit(0, max_lines) if words else None
    return result[2] if result else None


def layout_question(draw, question):
    for size in range(56, 31, -1):
        face = font(size, display=True)
        line_height = size + 10
        lines = wrap_question(draw, question, face, width=780, max_lines=235 // line_height)
        if lines is not None:
            return face, line_height, lines
    raise ValueError(f"Shorten or rephrase the banner question to fit at least two words per line: {question!r}")


def render_banner(entry: dict, run: int, target: Path, *, dark: bool = False) -> None:
    day = date.fromisoformat(entry["date"])
    image = Image.new("RGB", (1200, 630), "#101820" if dark else "#f5f8fc")
    draw = ImageDraw.Draw(image)
    ink, soft, accent = ("#f4f8fc", "#b8cbdc", "#66c6ff") if dark else ("#17212b", "#485768", "#0067b8")
    edge = "#3a5267" if dark else "#cddbe7"
    draw.rounded_rectangle((29, 61, 1171, 606), radius=22, fill=edge)
    draw.rounded_rectangle((25, 55, 1175, 600), radius=22, fill="#1b2835" if dark else "white")
    for x in range(38, 1170, 22):
        for y in range(195, 590, 22):
            draw.ellipse((x, y, x + 2, y + 2), fill="#2b4355" if dark else "#e8f3fc")
    draw.rectangle((26, 65, 1174, 178), fill="#ffb900")
    colors = ["#f25022", "#7fba00", "#00a4ef", "#ffb900"]
    for i, color in enumerate(colors):
        draw.rectangle((43 + i * 278, 45, 43 + (i + 1) * 278, 69), fill=color)
    for x in range(68, 1150, 70):
        draw.rounded_rectangle((x, 35, x + 10, 88), radius=5, fill="#9291b0")
        draw.line((x + 3, 39, x + 3, 83), fill="white", width=2)
    draw.text((58, 106), day.strftime("%B %Y"), font=font(33, display=True), fill="#17212b")
    if entry.get("warm_up"):
        draw.text((1066, 114), f"WARM-UP #{run:02}", font=font(23), fill="#17212b", anchor="ra")
    else:
        draw.text((969, 114), f"RUN #{run:02}", font=font(23), fill="#17212b")
    for x in range(26, 1175, 15):
        draw.line((x, 179, x + 8, 179), fill="#485768", width=2)
    draw.text((80, 259), str(day.day), font=font(166, display=True), fill=accent)
    draw.text((77, 449), day.strftime("%A").upper(), font=font(21), fill=soft)
    technique = entry["technique"]
    technique_size = 23
    while draw.textlength(technique, font=font(technique_size)) > 780:
        technique_size -= 1
    draw.text((330, 220), technique, font=font(technique_size), fill=accent)
    face, line_height, lines = layout_question(draw, entry["question"])
    for i, line in enumerate(lines):
        draw.text((326, 264 + i * line_height), line, font=face, fill=ink)
    draw.line((62, 521, 1138, 521), fill=edge, width=2)
    draw.text((62, 547), "your daily run", font=font(27, display=True), fill=ink)
    quip = entry.get("bannerQuip")
    quip_face = font(22)
    if not isinstance(quip, str) or not quip.strip() or len(quip.splitlines()) != 1:
        raise ValueError(f"{entry['question']!r} needs a single-line bannerQuip")
    if draw.textlength(quip, font=quip_face) > 840:
        raise ValueError(f"Shorten the banner quip to keep it on one line: {quip!r}")
    draw.text((1138, 552), quip, font=quip_face, fill=soft, anchor="ra")
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, optimize=True)
