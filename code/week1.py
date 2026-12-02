"""Week 1 figures for 'The Web of Heroes'.

Run from the go-nuts folder:  python code/week1.py
Reads the frozen course snapshot straight from the course site and
writes two PNGs into figures/.
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import networkx as nx
import numpy as np
import pandas as pd

BASE = "https://sunelehmann.com/socialgraphs2026-web/data/"
UA = {"User-Agent": "socialgraphs-course-student-script"}
OUT = Path(__file__).resolve().parent.parent / "figures"
OUT.mkdir(exist_ok=True)

# Colors (validated categorical slots 1-3 + text inks)
BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 10,
    "axes.edgecolor": INK2, "axes.labelcolor": INK, "text.color": INK,
    "xtick.color": INK2, "ytick.color": INK2,
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.8,
})


def load():
    nodes = pd.read_csv(BASE + "week1_nodes.tsv", sep="\t", comment="#",
                        quoting=3, storage_options=UA)
    edges = pd.read_csv(BASE + "week1_edges.tsv", sep="\t", comment="#",
                        names=["source", "target"], storage_options=UA)
    G = nx.DiGraph()
    G.add_nodes_from(nodes.node_id)
    G.add_edges_from(edges.itertuples(index=False))
    names = dict(zip(nodes.node_id, nodes.name))
    return G, names


def short(name):
    return name.split(" (")[0]


def degree_figure(G):
    ind = np.array([d for _, d in G.in_degree()])
    outd = np.array([d for _, d in G.out_degree()])
    fig, (a, b) = plt.subplots(1, 2, figsize=(11, 4.2))

    # Linear: histogram as step outlines so both stay readable
    bins = np.arange(0, ind.max() + 2) - 0.5
    for vals, col, lab in [(ind, BLUE, "in-degree (linked to)"),
                           (outd, ORANGE, "out-degree (links out)")]:
        a.hist(vals, bins=bins, histtype="step", linewidth=2, color=col, label=lab)
    a.set_xlim(-1, 110)
    a.set_xlabel("degree")
    a.set_ylabel("number of characters")
    a.set_title("Linear axes: almost everyone is on the left", loc="left", fontsize=11)
    a.annotate("Spider-Man\n106 links in", xy=(106, 1), xytext=(80, 25),
               color=INK2, fontsize=9, arrowprops=dict(arrowstyle="-", color=INK2))
    a.legend(frameon=False)

    # Log-log: counts per degree value (zeros dropped, they can't go on a log axis)
    for vals, col, lab in [(ind, BLUE, "in"), (outd, ORANGE, "out")]:
        k, c = np.unique(vals[vals > 0], return_counts=True)
        b.scatter(k, c, s=36, color=col, edgecolor="white", linewidth=1, zorder=3,
                  label=lab)
    b.set_xscale("log"); b.set_yscale("log")
    b.set_xlabel("degree (log)")
    b.set_ylabel("number of characters (log)")
    b.set_title("Log-log axes: in-degree has the long tail", loc="left", fontsize=11)
    b.annotate("Spider-Man (106)", xy=(106, 1), xytext=(45, 2.2), color=INK2,
               fontsize=9, arrowprops=dict(arrowstyle="-", color=INK2))
    b.annotate("top linker: 28", xy=(28, 1), xytext=(4.5, 1.4), color=INK2,
               fontsize=9, arrowprops=dict(arrowstyle="-", color=INK2))
    b.legend(frameon=False, title=None)
    fig.tight_layout()
    fig.savefig(OUT / "week1_degrees.png", dpi=160)
    plt.close(fig)


def network_figure(G, names):
    U = G.to_undirected()
    comps = sorted(nx.connected_components(U), key=len, reverse=True)
    giant = U.subgraph(comps[0])
    island = U.subgraph(comps[1])
    isolates = [n for c in comps[2:] for n in c]

    pos = nx.kamada_kawai_layout(giant)
    pos = nx.spring_layout(giant, pos=pos, k=0.12, iterations=60, seed=7)
    xs = np.array([p[0] for p in pos.values()]); ys = np.array([p[1] for p in pos.values()])
    right = xs.max() + 0.35

    # Island: small circle to the right, top
    ipos = nx.circular_layout(island, scale=0.18, center=(right + 0.2, ys.max() - 0.25))
    # Isolates: a neat grid to the right, bottom
    iso_pos = {}
    for i, n in enumerate(sorted(isolates, key=lambda n: names[n])):
        iso_pos[n] = (right + (i % 3) * 0.16, ys.min() + 0.55 - (i // 3) * 0.13)

    indeg = dict(G.in_degree())
    size = lambda n: 8 + indeg[n] * 4.5

    fig, ax = plt.subplots(figsize=(11, 8))
    ax.set_axis_off()
    nx.draw_networkx_edges(giant, pos, ax=ax, edge_color="#b9b9b9", width=0.4, alpha=0.6)
    nx.draw_networkx_nodes(giant, pos, ax=ax, node_color=BLUE,
                           node_size=[size(n) for n in giant], edgecolors="white",
                           linewidths=0.6)
    nx.draw_networkx_edges(island, ipos, ax=ax, edge_color=ORANGE, width=1.2, alpha=0.7)
    nx.draw_networkx_nodes(island, ipos, ax=ax, node_color=ORANGE,
                           node_size=[size(n) + 20 for n in island],
                           edgecolors="white", linewidths=0.6)
    nx.draw_networkx_nodes(G.subgraph(isolates), iso_pos, ax=ax, node_color=AQUA,
                           node_size=40, edgecolors="white", linewidths=0.6)

    # Label the biggest hubs only
    top = sorted(giant, key=lambda n: -indeg[n])[:6]
    cx0, cy0 = xs.mean(), ys.mean()
    angles = np.linspace(100, 100 + 360, len(top), endpoint=False)  # spread labels round
    order = sorted(top, key=lambda n: np.degrees(np.arctan2(pos[n][1] - cy0, pos[n][0] - cx0)) % 360)
    for n, ang in zip(order, angles):
        x, y = pos[n]
        r = 0.62
        lx, ly = cx0 + r * np.cos(np.radians(ang)), cy0 + r * np.sin(np.radians(ang))
        ax.annotate(f"{short(names[n])} ({indeg[n]})", xy=(x, y), xytext=(lx, ly),
                    ha="center", va="center", fontsize=9.5, color=INK, fontweight="bold",
                    bbox=dict(boxstyle="round,pad=0.25", fc="white", ec=GRID),
                    arrowprops=dict(arrowstyle="-", color=INK, lw=0.8))

    cx, cy = right + 0.2, ys.max() - 0.25
    ax.text(cx, cy + 0.25, "The Morituri island (9)", ha="center", color=INK,
            fontsize=10, fontweight="bold")
    ax.text(cx, cy - 0.27, "only link to each other", ha="center", color=INK2, fontsize=9)
    ax.text(right + 0.16, ys.min() + 0.68, "17 loners (no links at all)", ha="center",
            color=INK, fontsize=10, fontweight="bold")

    ax.text(xs.min(), ys.max() + 0.12,
            "Giant component: 277 characters, dot size = how many pages link to it",
            color=INK2, fontsize=10)
    fig.tight_layout()
    fig.savefig(OUT / "week1_network.png", dpi=160)
    plt.close(fig)


def print_facts(G, names):
    ind, outd = dict(G.in_degree()), dict(G.out_degree())
    print("nodes", G.number_of_nodes(), "edges", G.number_of_edges(),
          "isolates", nx.number_of_isolates(G))
    print("Spider-Man out-degree:", outd["Spider-Man"])
    a = np.array([ind[n] for n in G]); b = np.array([outd[n] for n in G])
    print("corr(in,out) =", round(np.corrcoef(a, b)[0, 1], 2))
    print("top in :", [(short(names[n]), ind[n]) for n in sorted(G, key=lambda n: -ind[n])[:5]])
    print("top out:", [(short(names[n]), outd[n]) for n in sorted(G, key=lambda n: -outd[n])[:5]])


if __name__ == "__main__":
    G, names = load()
    print_facts(G, names)
    degree_figure(G)
    network_figure(G, names)
    print("saved figures to", OUT)
