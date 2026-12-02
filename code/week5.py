"""Week 5: does network fame buy you more words? Page length vs in-degree.

Run:  python code/week5.py
"""
import re
import sys
import urllib.parse
import zipfile
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short, OUT, BLUE, ORANGE, INK, INK2  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"


def pages():
    z = zipfile.ZipFile(DATA / "marvel_pages.zip")
    return {urllib.parse.unquote(Path(n).name[:-4]): z.read(n).decode("utf-8")
            for n in z.namelist() if n.endswith(".txt") and "README" not in n}


def words(t):
    return re.findall(r"[A-Za-z][A-Za-z'\-]*", t)


def sections(t):
    # headings survive as short lines without a final full stop
    return [l.strip() for l in t.splitlines() if 0 < len(l.strip()) < 60 and not l.strip().endswith(".")]


def main():
    G, names = load()
    P = pages()
    assert set(P) == set(G)
    nodes = sorted(G)
    L = np.array([len(words(P[v])) for v in nodes])
    k = np.array([G.in_degree(v) for v in nodes])
    print("words: median", int(np.median(L)), "min", L.min(), "max", L.max())

    # Fit log(words) = a + b log(in+1)
    x, y = np.log10(k + 1), np.log10(L)
    b, a = np.polyfit(x, y, 1)
    r = np.corrcoef(x, y)[0, 1]
    res = y - (a + b * x)
    print(f"fit: words ~ {10**a:.0f} * (in+1)^{b:.2f}; r={r:.2f}, r^2={r*r:.2f}")
    from scipy.stats import spearmanr
    print("spearman", round(spearmanr(k, L).statistic, 2))

    order = np.argsort(res)
    lo, hi = [nodes[i] for i in order[:6]], [nodes[i] for i in order[::-1][:6]]
    for lab, group in [("ABOVE (more words than fame predicts)", hi), ("BELOW", lo)]:
        print(lab)
        for v in group:
            i = nodes.index(v)
            secs = [s for s in sections(P[v]) if len(s.split()) <= 6][:14]
            print(f"  {names[v]}: in={k[i]} words={L[i]} x{10**res[i]:.1f}  sections: {secs}")

    # --- figure -----------------------------------------------------------------
    fig, ax = plt.subplots(figsize=(9.5, 6))
    ax.scatter(k + 1, L, s=26, color=BLUE, alpha=0.55, edgecolor="white", linewidth=0.6)
    xs = np.linspace(0, np.log10(k.max() + 1), 50)
    ax.plot(10**xs, 10**(a + b * xs), color=INK2, lw=1.5, ls="--")
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("pages linking here + 1 (log)")
    ax.set_ylabel("words on the page (log)")
    ax.set_title(f"Fame buys words, but not reliably (r = {r:.2f})", loc="left", fontsize=12)
    picks = hi[:3] + lo[:3] + ["Spider-Man"]
    for v in picks:
        i = nodes.index(v)
        col = ORANGE if v != "Spider-Man" else INK
        ax.scatter(k[i] + 1, L[i], s=50, color=col, edgecolor="white", linewidth=1, zorder=4)
        dy = 1.35 if v in hi else 0.72
        ax.annotate(short(names[v]), xy=(k[i] + 1, L[i]), xytext=(k[i] + 1, L[i] * dy),
                    ha="center", fontsize=9.5, color=INK,
                    arrowprops=dict(arrowstyle="-", color=INK2, lw=0.7))
    fig.tight_layout(); fig.savefig(OUT / "week5_words.png", dpi=160); plt.close(fig)


if __name__ == "__main__":
    main()
