"""Week 7: can text build the network? Name-mention network vs hyperlink network.

Run:  python code/week7.py
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short, OUT, BLUE, ORANGE, AQUA, INK, INK2  # noqa: E402
from week5 import pages  # noqa: E402


def main():
    G, names = load()
    P = pages()
    # Name each character by its display name without the "(Marvel Comics)" style tag
    label = {v: short(names[v]) for v in G}
    owners = defaultdict(list)
    for v, n in label.items():
        owners[n].append(v)
    shared = {n: vs for n, vs in owners.items() if len(vs) > 1}
    print("names shared by several pages:", {n: len(vs) for n, vs in shared.items()})

    pats = {n: re.compile(r"(?<![A-Za-z\-])" + re.escape(n) + r"(?![A-Za-z\-])") for n in owners}
    M = set()          # A -> B if B's name appears on A's page
    hits = {}
    for a in G:
        text = P[a]
        for n, vs in owners.items():
            if n == label[a]:
                continue
            c = len(pats[n].findall(text))
            if c:
                for b in vs:
                    if b != a:
                        M.add((a, b)); hits[(a, b)] = c
    L = set(G.edges())
    both, link_only, text_only = L & M, L - M, M - L
    print(f"links {len(L)}, mentions {len(M)}, both {len(both)}, links only {len(link_only)}, text only {len(text_only)}")

    amb = {e for e in text_only if label[e[1]] in shared}
    uniq = text_only - amb
    print("text-only via shared name:", len(amb), "| unique name:", len(uniq))
    lo_amb = {e for e in link_only if label[e[1]] in shared}
    print("link-only edges:", len(link_only), "of which target has shared name:", len(lo_amb))

    # most-mentioned unique-name text-only edges
    top = sorted(uniq, key=lambda e: -hits[e])[:15]
    print("top text-only (unique name):", [(label[a], label[b], hits[(a, b)]) for a, b in top])
    # which target names cause most text-only edges?
    cnt = defaultdict(int)
    for a, b in uniq:
        cnt[label[b]] += 1
    print("targets with most text-only edges:", sorted(cnt.items(), key=lambda x: -x[1])[:15])
    lo = sorted(link_only, key=lambda e: -G.in_degree(e[1]))[:15]
    print("sample link-only:", [(label[a], names[b]) for a, b in list(link_only)[:15]])

    return dict(L=L, M=M, both=both, link_only=link_only, text_only=text_only, amb=amb, uniq=uniq,
                cnt=cnt, label=label, hits=hits, names=names, G=G, P=P, shared=shared)


def figure(r):
    rows = [("Linked AND named in the text", len(r["both"]), BLUE),
            ("Linked, but that name never appears in the text", len(r["link_only"]), ORANGE),
            ("Named, not linked: name shared by 2-3 pages", len(r["amb"]), AQUA),
            ("Named, not linked: trap, title or unlinked mention", len(r["uniq"]), AQUA)]
    fig, ax = plt.subplots(figsize=(9.5, 3.8))
    y = np.arange(len(rows))[::-1]
    for yi, (lab, v, col) in zip(y, rows):
        ax.barh(yi, v, color=col, height=0.6)
        ax.text(v + 20, yi, f"{v:,}", va="center", fontsize=10, color=INK)
    ax.set_yticks(y); ax.set_yticklabels([r_[0] for r_ in rows], fontsize=10)
    ax.set_xlabel("number of A → B connections")
    ax.grid(axis="y", visible=False)
    ax.set_xlim(0, 1800)
    ax.set_title("Text finds 86% of the real links, plus 1,270 that aren't there", loc="left", fontsize=12)
    fig.tight_layout(); fig.savefig(OUT / "week7_text_vs_links.png", dpi=160); plt.close(fig)


if __name__ == "__main__":
    r = main()
    figure(r)
    P = r["P"]
    print("Morbius says 'Brother Voodoo':", P["Morbius,_the_Living_Vampire"].count("Brother Voodoo")
          if "Morbius,_the_Living_Vampire" in P else [k for k in P if k.startswith("Morbius")])
    ui = "Iron_Man_(Ultimate_Marvel_character)"
    print("Ultimate Iron Man says 'Rhodes':", P[ui].count("Rhodes"), "'War Machine':", P[ui].count("War Machine"))
