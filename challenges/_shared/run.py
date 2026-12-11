"""Shared helpers for daily-run notebooks: env loading, timed model calls, and run summaries."""
from __future__ import annotations

import os
import time
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# USD per 1M tokens, Foundry pay-as-you-go (Global Standard). Update with the date you checked.
PRICING_CHECKED = "pending author run"
PRICING = {
    # "gpt-4.1-mini": {"input": 0.40, "output": 1.60},
}


_WARNED = False


def load_env() -> dict[str, str] | None:
    """Load .env from the repo root. Returns None (with a friendly hint) when not configured."""
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if line.strip() and not line.lstrip().startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))
    needed = ["AZURE_AI_ENDPOINT", "AZURE_AI_API_KEY", "AZURE_AI_MODEL"]
    if not all(os.environ.get(k) for k in needed):
        global _WARNED
        if _WARNED:
            return None
        _WARNED = True
        print("⏸  No Foundry configuration found. Copy .env.example to .env and set your deployment,")
        print("   or just read the author's saved outputs below.")
        return None
    return {k: os.environ[k] for k in needed}


@dataclass
class Run:
    label: str
    model: str
    seconds: float
    input_tokens: int
    output_tokens: int
    text: str = field(repr=False)

    @property
    def cost(self) -> float | None:
        p = PRICING.get(self.model)
        if not p:
            return None
        return (self.input_tokens * p["input"] + self.output_tokens * p["output"]) / 1_000_000


RUNS: list[Run] = []


def chat(prompt: str, *, label: str, system: str | None = None, **kwargs) -> Run | None:
    """One timed chat completion against a Foundry PAYG deployment."""
    cfg = load_env()
    if cfg is None:
        return None
    from openai import OpenAI

    client = OpenAI(base_url=cfg["AZURE_AI_ENDPOINT"], api_key=cfg["AZURE_AI_API_KEY"])
    messages = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": prompt}]
    start = time.perf_counter()
    resp = client.chat.completions.create(model=cfg["AZURE_AI_MODEL"], messages=messages, **kwargs)
    elapsed = time.perf_counter() - start
    run = Run(label, cfg["AZURE_AI_MODEL"], elapsed, resp.usage.prompt_tokens, resp.usage.completion_tokens,
              resp.choices[0].message.content or "")
    RUNS.append(run)
    return run


def summary() -> None:
    """Print the tokens · time · cost table for every call made in this notebook."""
    if not RUNS:
        print("⏸  Pending author run: this table fills in when the notebook is executed against Foundry.")
        return
    print(f"{'call':<22}{'model':<18}{'in tok':>8}{'out tok':>9}{'time':>9}{'cost':>11}")
    for r in RUNS:
        cost = f"${r.cost:.5f}" if r.cost is not None else "n/a"
        print(f"{r.label:<22}{r.model:<18}{r.input_tokens:>8}{r.output_tokens:>9}{r.seconds:>8.2f}s{cost:>11}")
    print(f"\nPricing checked: {PRICING_CHECKED}")
