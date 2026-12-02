"""Week 2 figures for 'The Web of Heroes': real Marvel vs grown models.

Run from the go-nuts folder:  python code/week2.py
"""
from pathlib import Path
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import networkx as nx
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, OUT, BLUE, ORANGE, AQUA, INK, INK2, GRID  # noqa: E402  (shared style)

RUNS = 200
rng = np.random.default_rng(2026)


def ccdf(deg):
    """P(K >= k) for every distinct k >= 1."""
    deg = np.asarray(deg)
    ks = np.unique(deg[deg > 0])
    return ks, np.array([(deg >= k).mean() for k in ks])


def tail_alpha(deg, kmin):
    """Discrete power-law exponent, Clauset et al. approximation."""
    x = np.asarray([d for d in deg if d >= kmin], float)
    return 1 + len(x) / np.log(x / (kmin - 0.5)).sum(), len(x)


def main():
    G, names = load()
    U = G.to_undirected()            # a link either way counts as one friendship
    n, E = U.number_of_nodes(), U.number_of_edges()
    real = np.array([d for _, d in U.degree()])
    m = round(E / n)                 # BA adds m edges per new node -> about m*n edges
    print(f"undirected: n={n} E={E} mean degree={real.mean():.2f} -> BA m={m}")

    # --- grow many BA and ER networks ---------------------------------------
    grid = np.unique(np.round(np.logspace(0, np.log10(250), 60)).astype(int))
    def ccdf_on_grid(deg):
        deg = np.asarray(deg)
        return np.array([(deg >= k).mean() for k in grid])

    ba_curves, er_curves, ba_max, ba_clust, er_max = [], [], [], [], []
    for i in range(RUNS):
        B = nx.barabasi_albert_graph(n, m, seed=int(rng.integers(1e9)))
        R = nx.gnm_random_graph(n, E, seed=int(rng.integers(1e9)))
        bd = [d for _, d in B.degree()]; rd = [d for _, d in R.degree()]
        ba_curves.append(ccdf_on_grid(bd)); er_curves.append(ccdf_on_grid(rd))
        ba_max.append(max(bd)); er_max.append(max(rd))
        if i < 50:
            ba_clust.append(nx.transitivity(B))
    ba_curves, er_curves = np.array(ba_curves), np.array(er_curves)

    print("BA edges", B.number_of_edges())
    print("max degree real", real.max(), "| BA median", np.median(ba_max),
          "95% range", np.percentile(ba_max, [2.5, 97.5]), "| ER median", np.median(er_max))
    print("min degree real", real.min(), "BA min", m)
    print("real degree <", m, ":", (real < m).sum(), "characters")
    print("transitivity real", round(nx.transitivity(U), 3), "BA mean", round(np.mean(ba_clust), 3))
    a_real, nt = tail_alpha(real, 10)
    print(f"tail exponent real (k>=10): {a_real:.2f} on {nt} nodes; BA theory = 3")

    # --- degree-preserving shuffle of the directed network -------------------
    def stats(D):
        return {"reciprocity": nx.reciprocity(D),
                "transitivity": nx.transitivity(D.to_undirected())}
    # (Not testing islands: directed_edge_swap rewires along connected paths,
    #  so it can never merge components - the test would be rigged.)
    real_s = stats(G)
    shuf = {k: [] for k in real_s}
    for i in range(30):
        S = G.copy()
        nx.directed_edge_swap(S, nswap=4 * S.number_of_edges(), max_tries=10**6,
                              seed=int(rng.integers(1e9)))
        for k, v in stats(S).items():
            shuf[k].append(v)
    for k in real_s:
        print(f"shuffle {k}: real {real_s[k]:.3f}  shuffled mean {np.mean(shuf[k]):.3f}"
              f"  range {np.min(shuf[k]):.3f}-{np.max(shuf[k]):.3f}")

    # --- friendship paradox (undirected) -------------------------------------
    lower = sum(1 for v in U if U.degree(v) > 0 and
                np.mean([U.degree(u) for u in U[v]]) > U.degree(v))
    print("friendship paradox: neighbours more popular for", lower, "of",
          sum(1 for v in U if U.degree(v) > 0))

    # --- figure ---------------------------------------------------------------
    fig, ax = plt.subplots(figsize=(9, 5.6))
    for curves, col, lab in [(er_curves, AQUA, "Random (same no. of links)"),
                             (ba_curves, ORANGE, f"Preferential attachment, m={m}")]:
        lo, mid, hi = np.percentile(curves, [2.5, 50, 97.5], axis=0)
        mask = mid > 0
        ax.fill_between(grid[mask], np.maximum(lo[mask], 1 / n), hi[mask],
                        color=col, alpha=0.18, linewidth=0)
        ax.plot(grid[mask], mid[mask], color=col, linewidth=2, label=lab)
    k, p = ccdf(real)
    ax.scatter(k, p, s=34, color=BLUE, edgecolor="white", linewidth=1, zorder=4,
               label="Real Marvel network")
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_ylim(1 / n * 0.7, 1.15)
    ax.set_xlabel("degree k (links in or out, log)")
    ax.set_ylabel("share of characters with degree ≥ k (log)")
    ax.set_title("Real vs grown: the hubs are bigger, and the small fry smaller",
                 loc="left", fontsize=12)
    ax.annotate("Spider-Man", xy=(real.max(), 1 / n), xytext=(28, 0.0045),
                color=INK2, fontsize=9.5, arrowprops=dict(arrowstyle="-", color=INK2))
    ax.annotate(f"BA can't go below {m}:\nevery new node arrives\nwith {m} links",
                xy=(m, 1), xytext=(1.25, 0.06), color=INK2, fontsize=9.5,
                arrowprops=dict(arrowstyle="-", color=INK2))
    ax.legend(frameon=False, loc="lower left")
    fig.tight_layout()
    fig.savefig(OUT / "week2_ccdf.png", dpi=160)
    plt.close(fig)
    print("saved", OUT / "week2_ccdf.png")


if __name__ == "__main__":
    main()
