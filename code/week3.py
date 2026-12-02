"""Week 3: six degrees of Spider-Man + knocking out hubs.

Run from anywhere:  python code/week3.py
Writes figures/week3_removal.png and posts/week3_graph.js (data for the tool).
"""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import networkx as nx
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short, OUT, BLUE, ORANGE, AQUA, INK2  # noqa: E402

SITE = Path(__file__).resolve().parent.parent
TARGET = "Spider-Man"


def chains(G, names):
    # Directed: follow links *out of* each page until you land on Spider-Man.
    dist = nx.shortest_path_length(G.reverse(copy=False), TARGET)  # dist[v] = steps v -> Spider-Man
    reach = {v: d for v, d in dist.items() if v != TARGET}
    hist = np.bincount(list(reach.values()))
    print("can reach Spider-Man:", len(reach), "of", G.number_of_nodes() - 1)
    print("steps histogram:", dict(enumerate(hist)))
    print("mean steps:", round(np.mean(list(reach.values())), 2))
    far = max(reach.values())
    for v in [v for v, d in reach.items() if d == far]:
        path = nx.shortest_path(G, v, TARGET)
        print("LONGEST", far, " -> ".join(short(names[p]) for p in path))
        print("   out-degrees along path:", [G.out_degree(p) for p in path])
    cant = [v for v in G if v != TARGET and v not in reach]
    print("cannot reach:", len(cant), "| of which out-degree 0:",
          sum(G.out_degree(v) == 0 for v in cant))
    print("  others that can't:", [short(names[v]) for v in cant if G.out_degree(v) > 0])
    return reach


def removal(G, names):
    U = G.to_undirected()
    n = U.number_of_nodes()
    steps = 60

    def run(order_fn):
        H = U.copy(); sizes = [len(max(nx.connected_components(H), key=len)) / n]
        for _ in range(steps):
            H.remove_node(order_fn(H)); sizes.append(len(max(nx.connected_components(H), key=len)) / n)
        return np.array(sizes)

    indeg = dict(G.in_degree())
    by_fame = run(lambda H: max(H, key=lambda v: indeg[v]))           # most linked-to first
    by_degree = run(lambda H: max(H, key=H.degree))                    # adaptive: current biggest hub
    by_btw = run(lambda H: max(nx.betweenness_centrality(H).items(), key=lambda x: x[1])[0])
    rng = np.random.default_rng(3)
    rand = np.mean([run(lambda H: list(H)[rng.integers(len(H))]) for _ in range(20)], axis=0)

    for name, s in [("fame", by_fame), ("degree", by_degree), ("betweenness", by_btw), ("random", rand)]:
        half = np.argmax(s < 0.5) if (s < 0.5).any() else None
        print(f"removal {name}: after 10 -> {s[10]:.2f}, after 30 -> {s[30]:.2f}, "
              f"after 60 -> {s[60]:.2f}, below 50% at {half}")

    fig, ax = plt.subplots(figsize=(9, 5.2))
    x = np.arange(steps + 1)
    ax.plot(x, 1 - x / n, color=INK2, lw=1.2, ls="--")
    ax.text(41, 1 - 41 / n + 0.025, "most it could be (nobody cut off)", color=INK2,
            fontsize=9, rotation=-8)
    ax.plot(x, rand, color=AQUA, lw=2, label="Random characters (average of 20)")
    ax.plot(x, by_fame, color=ORANGE, lw=2, label="Most linked-to first (Spider-Man, Hulk, ...)")
    ax.plot(x, by_btw, color=BLUE, lw=2, label="Biggest bridge first (betweenness, recomputed)")
    ax.set_ylim(0, 1); ax.set_xlim(0, steps)
    ax.set_xlabel("characters removed")
    ax.set_ylabel("share of all 303 still in the biggest piece")
    ax.set_title("Deleting Marvel's hubs one by one", loc="left", fontsize=12)
    ax.legend(frameon=False, loc="lower left")
    fig.tight_layout(); fig.savefig(OUT / "week3_removal.png", dpi=160); plt.close(fig)
    return by_fame, by_btw, rand


def export(G, names):
    data = {"names": {v: names[v] for v in G},
            "out": {v: sorted(G.successors(v)) for v in G}}
    js = "window.MARVEL = " + json.dumps(data, separators=(",", ":")) + ";\n"
    (SITE / "posts" / "week3_graph.js").write_text(js, encoding="utf-8")


if __name__ == "__main__":
    G, names = load()
    chains(G, names)
    removal(G, names)
    export(G, names)
    print("done")
