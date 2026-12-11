"""Generates challenges/day-01-tokenization/notebook.ipynb (trial authoring helper)."""
import json
from pathlib import Path
import nbformat as nbf

md, code = nbf.v4.new_markdown_cell, nbf.v4.new_code_cell
cells = [
md("""# How does tokenization work?
**daily-run · run #01 · technique: tokenizer awareness**

Models don't read letters, and they don't read words. They read **tokens**, and you pay for them in both **cost** and **time**.
Today you'll *build* a real tokenizer, use it to *debug* three classic "the model is dumb" moments, and learn one spell that fixes them.

> **Two ways to use this notebook**
> 1. **Read it.** Every output below is saved from the author's run, so no model account is needed.
> 2. **Run it.** Fork the repo, copy `.env.example` to `.env` and set your Foundry endpoint, API key and model deployment (pay-as-you-go models), then run all cells."""),
md("""## 1 · Predict first
Before building anything, make a guess. A common rule of thumb is **one token per word**. Write down your prediction for each sentence."""),
code("""sentences = [
    "The quick brown fox jumps over the lazy dog.",
    "How many r's are in strawberry?",
    "What is 123456789 + 987654321?",
    "東京で一番おいしいラーメンはどこですか？",
]
for s in sentences:
    print(f"{len(s.split()):>3} words  ←  {s}")"""),
md("""## 2 · Build a tokenizer (with a real vocabulary)
We'll load **o200k_base**, a real 200k-token vocabulary used by recent OpenAI models, and implement **byte-pair encoding (BPE)** ourselves in about 20 lines.
The idea: start from raw bytes, then repeatedly merge the adjacent pair that the vocabulary ranks highest, until no merge applies.

<figure class="notebook-figure">
<ol class="token-flow">
<li><strong>Input text</strong> <code>hello world</code></li>
<li><strong>Token pieces</strong> <code>hello</code> <code>·world</code></li>
<li><strong>Token IDs</strong> <code>24912</code> <code>2375</code></li>
</ol>
<figcaption>One input becomes two tokens. The dot shows the leading space in the second token.</figcaption>
</figure>"""),
code("""import base64, re, sys, urllib.request
from pathlib import Path

sys.path.insert(0, "../_shared")
import run as dr  # timed model calls + the run summary

cache = Path("../../.cache/o200k_base.tiktoken")
if not cache.exists():
    cache.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve("https://openaipublic.blob.core.windows.net/encodings/o200k_base.tiktoken", cache)

ranks = {base64.b64decode(tok): int(rank) for tok, rank in (l.split() for l in cache.read_text().splitlines() if l)}
by_rank = {r: b for b, r in ranks.items()}
print(f"Loaded {len(ranks):,} tokens")"""),
code("""# Split text into word-ish pieces first. This is a simplified pre-tokenizer, so counts can differ
# slightly from the production `tiktoken` library (especially for non-Latin scripts).
# then run byte-pair merges inside each piece.
PRE = re.compile(r"'(?:[sdmt]|ll|ve|re)| ?[^\\W\\d_]+|\\d{1,3}| ?[^\\s\\w]+[\\r\\n]*|\\s+(?!\\S)|\\s+")

def bpe(piece: bytes) -> list[int]:
    parts = [bytes([b]) for b in piece]
    while len(parts) > 1:
        pairs = [(ranks.get(parts[i] + parts[i + 1], float("inf")), i) for i in range(len(parts) - 1)]
        rank, i = min(pairs)
        if rank == float("inf"):
            break
        parts[i:i + 2] = [parts[i] + parts[i + 1]]
    return [ranks[p] for p in parts]

def encode(text: str) -> list[int]:
    return [t for piece in PRE.findall(text) for t in bpe(piece.encode("utf-8"))]

def pieces(text: str) -> list[str]:
    return [by_rank[t].decode("utf-8", errors="replace") for t in encode(text)]

encode("hello world"), pieces("hello world")"""),
code("""from IPython.display import HTML, display

def chips(text: str) -> None:
    \"\"\"Show each token as a chip, the same way the daily-run logo does.\"\"\"
    tints = ["#fde68a", "#bfdbfe", "#fbcfe8", "#bbf7d0", "#ddd6fe"]
    html = "".join(
        f'<span style="background:{tints[i % len(tints)]};color:#1b1a17;border-radius:4px;padding:1px 3px;margin:1px;'
        f'font-family:ui-monospace,monospace;white-space:pre;display:inline-block">{p.replace(" ", "·")}</span>'
        for i, p in enumerate(pieces(text))
    )
    display(HTML(f'<div style="line-height:2">{html} <b style="margin-left:8px">{len(encode(text))} tok</b></div>'))

chips("daily-run: one question, one notebook, every day")"""),
md("""## 3 · Observe: your guess vs. the tokenizer"""),
code("""print(f"{'words':>6}{'tokens':>8}   sentence")
for s in sentences:
    print(f"{len(s.split()):>6}{len(encode(s)):>8}   {s}")
for s in sentences:
    chips(s)"""),
md("""## 4 · Debug three "the model is dumb" moments
Each of these is a famous failure. Look at the chips and form a hypothesis *before* reading the explanation."""),
code("""chips("strawberry")
chips(" strawberry")
chips("123456789 + 987654321")"""),
md("""**Bug 1 · Counting letters.** The model never sees `s-t-r-a-w-b-e-r-r-y`. It sees a few multi-letter chunks, so "how many r's?" asks it to count characters inside units it can't open.

**Bug 2 · A leading space changes everything.** On its own, `strawberry` is three chunks, but ` strawberry` (with the space it has mid-sentence) is a *single* token. The same word can look completely different to the model depending on what comes before it.

**Bug 3 · Arithmetic on long numbers.** Digits are grouped in chunks of up to three, so column-by-column addition is not how the model sees the problem."""),
code("""# Same meaning, very different token bills
for s in ["Where is the best ramen in Tokyo?", sentences[3]]:
    print(f"{len(encode(s)):>3} tok · {len(s):>3} chars · {len(encode(s)) / len(s):.2f} tok/char  {s}")"""),
md("""## 5 · The spell: make the tokens match the task
If the task is about **letters**, give the model **letters**. Separating characters turns each one into its own token, so the model can actually count."""),
code("""chips("strawberry")
chips("s t r a w b e r r y")"""),
code("""naive = dr.chat("How many times does the letter r appear in strawberry? Answer with a number.", label="naive")
spelled = dr.chat(
    "Spell the word strawberry one letter per line, numbering each line, then count the lines that contain r. "
    "Finish with: ANSWER: <number>",
    label="token-aware",
)
for r in (naive, spelled):
    if r:
        print(f"--- {r.label} ({r.seconds:.2f}s, {r.output_tokens} output tokens)\\n{r.text}\\n")"""),
md("""## 6 · The author's run: tokens · time · cost
Every daily-run ends with the same receipt. Better answers aren't free: notice how the spell trades **more output tokens and time** for correctness."""),
code("""dr.summary()"""),
md("""## 7 · Your turn
Pick a word, number, or sentence in another language you think will split strangely.
**Predict** the token count, run `chips(...)`, then try a prompt that changes how the model sees it."""),
code("""# chips("...")
"""),
md("""### Takeaway
**When a model fails at something "easy," look at the tokens.** Reshape the input so the units match the task, and measure what it costs you in tokens and time."""),
]
nb = nbf.v4.new_notebook(cells=cells, metadata={"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"}})
out = Path(__file__).resolve().parents[1] / "challenges/day-01-tokenization/notebook.ipynb"
nbf.write(nb, out)
(out.parent / "challenge.json").write_text(json.dumps({
    "id": "day-01-tokenization", "question": "How does tokenization work?", "technique": "Tokenizer awareness",
    "teaser": "Count, color and break tokens until spelling and arithmetic stop being mysterious.",
}, indent=2) + "\n")
print("wrote", out)
