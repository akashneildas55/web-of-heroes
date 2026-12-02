"""Week 4: does Marvel split into teams? Louvain communities, weighted vs unweighted.

Run:  python code/week4.py
"""
import sys
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import networkx as nx
import numpy as np
import pandas as pd
from sklearn.metrics import normalized_mutual_info_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short, OUT, INK, INK2, GRID  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
# validated categorical slots 1-8
PAL = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]


def weighted_undirected(G):
    w = pd.read_csv(DATA / "week4_edges_weighted.tsv", sep="\t", comment="#",
                    names=["source", "target", "weight"])
    W = nx.Graph(); W.add_nodes_from(G)
    for s, t, x in w.itertuples(index=False):
        x = int(x)
        if W.has_edge(s, t):
            W[s][t]["weight"] += x
        else:
            W.add_edge(s, t, weight=x)
    return W


def labels(parts, nodes):
    lab = {}
    for i, c in enumerate(parts):
        for v in c:
            lab[v] = i
    return [lab[v] for v in nodes]


def main():
    G, names = load()
    W = weighted_undirected(G)
    giant = W.subgraph(max(nx.connected_components(W), key=len)).copy()
    nodes = sorted(giant)
    print("giant", giant.number_of_nodes(), giant.number_of_edges())

    # Louvain is random: run several seeds, keep the best modularity of each kind
    def best(weight):
        runs = [nx.community.louvain_communities(giant, weight=weight, seed=s, resolution=1.0) for s in range(20)]
        mods = [nx.community.modularity(giant, r, weight=weight) for r in runs]
        i = int(np.argmax(mods))
        return sorted(runs[i], key=len, reverse=True), mods[i], runs

    cw, qw, runs_w = best("weight")
    cu, qu, runs_u = best(None)
    lw, lu = labels(cw, nodes), labels(cu, nodes)
    print(f"weighted: {len(cw)} communities, Q={qw:.3f}, sizes {[len(c) for c in cw]}")
    print(f"unweighted: {len(cu)} communities, Q={qu:.3f}, sizes {[len(c) for c in cu]}")
    print("NMI weighted vs unweighted:", round(normalized_mutual_info_score(lw, lu), 3))
    # How stable is each method with itself across seeds?
    self_w = [normalized_mutual_info_score(lw, labels(r, nodes)) for r in runs_w]
    self_u = [normalized_mutual_info_score(lu, labels(r, nodes)) for r in runs_u]
    print("NMI best-vs-other seeds: weighted", round(np.mean(self_w), 3), "unweighted", round(np.mean(self_u), 3))

    # Null: modularity of degree-preserving shuffles
    qs = []
    for s in range(10):
        R = nx.Graph(giant)
        nx.double_edge_swap(R, nswap=4 * R.number_of_edges(), max_tries=10**6, seed=s)
        qs.append(nx.community.modularity(R, nx.community.louvain_communities(R, seed=s)))
    print("unweighted Q real", round(qu, 3), "shuffled", round(np.mean(qs), 3), round(np.max(qs), 3))

    deg = dict(giant.degree(weight="weight"))
    for i, c in enumerate(cw):
        top = sorted(c, key=lambda v: -deg[v])[:8]
        print(f"W{i} ({len(c)}):", ", ".join(short(names[v]) for v in top))
    for i, c in enumerate(cu):
        top = sorted(c, key=lambda v: -deg[v])[:6]
        print(f"U{i} ({len(c)}):", ", ".join(short(names[v]) for v in top))

    # Who moves? characters whose weighted community's best match differs
    cross = pd.crosstab(pd.Series(lw, name="w"), pd.Series(lu, name="u"))
    match = cross.idxmax(axis=1)
    movers = [v for v, a, b in zip(nodes, lw, lu) if match[a] != b]
    print("movers:", len(movers), [short(names[v]) for v in sorted(movers, key=lambda v: -deg[v])[:15]])

    pd.DataFrame({"node": nodes, "weighted": lw, "unweighted": lu}).to_csv(
        DATA / "week4_communities.csv", index=False)

    # --- figure: weighted communities -------------------------------------------
    # Group layout: each community gets its own spot on a big circle
    pos, centers = {}, {}
    K = len(cw)
    for i, c in enumerate(cw):
        ang = np.pi / 2 - 2 * np.pi * i / K
        centers[i] = np.array([np.cos(ang), np.sin(ang)]) * 2.6
        sub = giant.subgraph(c)
        p = nx.spring_layout(sub, weight="weight", k=0.35, iterations=200, seed=4)
        for v, xy in p.items():
            pos[v] = centers[i] + xy * 0.75
    comm = {v: i for i, c in enumerate(cw) for v in c}
    inner = [(a, b) for a, b in giant.edges() if comm[a] == comm[b]]
    outer = [(a, b) for a, b in giant.edges() if comm[a] != comm[b]]
    print(f"edges inside communities: {len(inner)}, between: {len(outer)}")
    fig, ax = plt.subplots(figsize=(11, 10)); ax.set_axis_off(); ax.set_aspect("equal")
    nx.draw_networkx_edges(giant, pos, edgelist=outer, ax=ax, edge_color="#d4d4d4", width=0.3, alpha=0.5)
    nx.draw_networkx_edges(giant, pos, edgelist=inner, ax=ax, width=0.6, alpha=0.55,
                           edge_color=[PAL[comm[a]] for a, b in inner])
    for i, c in enumerate(cw):
        col = PAL[i] if i < len(PAL) else "#9c9c9c"
        nx.draw_networkx_nodes(giant, pos, nodelist=list(c), ax=ax, node_color=col,
                               node_size=[12 + deg[v] * 1.6 for v in c],
                               edgecolors="white", linewidths=0.6)
    # Names we gave each community after reading its members (keyed by its top member)
    NAMES = {"Wolverine_(character)": "X-Men", "Hulk": "Hulk's world", "Spider-Man": "Spider family",
             "Scarlet_Witch": "Avengers & Invaders", "Quasar_(character)": "Cosmic",
             "Doctor_Strange": "Supernatural", "Iron_Fist_(character)": "Street level",
             "Black_Widow_(Natasha_Romanova)": "Spies & machines"}
    handles = []
    for i, c in enumerate(cw):
        top = max(c, key=lambda v: deg[v])
        lab = NAMES.get(top, short(names[top]))
        print("label", i, top, "->", lab)
        u = centers[i] / np.linalg.norm(centers[i])
        xy = centers[i] + u * 1.05
        ha = "left" if u[0] > 0.5 else "right" if u[0] < -0.5 else "center"
        ax.text(xy[0], xy[1],f"{lab}\n{', '.join(short(names[v]) for v in sorted(c, key=lambda v: -deg[v])[:3])}", ha=ha, va="center", fontsize=11, fontweight="bold",
                color=INK, bbox=dict(boxstyle="round,pad=0.3", fc="white", ec=PAL[i], lw=1.5, alpha=0.92))
        handles.append(plt.Line2D([], [], marker="o", ls="", color=PAL[i], markersize=8,
                                  label=f"{lab} ({len(c)})"))
    fig.savefig(OUT / "week4_communities.png", dpi=160, bbox_inches="tight")
    plt.close(fig)
    return giant, cw, pos, deg, names


if __name__ == "__main__":
    main()
