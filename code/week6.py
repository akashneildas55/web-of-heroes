"""Week 6: textually close, structurally far. TF-IDF cosine vs network distance.

Run:  python code/week6.py
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import networkx as nx
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short, OUT, BLUE, ORANGE, INK, INK2  # noqa: E402
from week5 import pages  # noqa: E402


def main():
    G, names = load()
    P = pages()
    nodes = sorted(G)
    U = G.to_undirected()
    giant = max(nx.connected_components(U), key=len)
    nodes = [v for v in nodes if v in giant]          # distances only make sense inside the giant
    texts = [P[v] for v in nodes]

    vec = TfidfVectorizer(stop_words="english", min_df=2, max_df=0.5, sublinear_tf=True,
                          token_pattern=r"(?u)\b[A-Za-z][A-Za-z\-']+\b")
    X = vec.fit_transform(texts)
    S = (X @ X.T).toarray()
    vocab = np.array(vec.get_feature_names_out())

    D = dict(nx.all_pairs_shortest_path_length(U.subgraph(giant)))
    iu = np.triu_indices(len(nodes), 1)
    sim = S[iu]
    dist = np.array([D[nodes[i]][nodes[j]] for i, j in zip(*iu)])
    for d in sorted(set(dist)):
        print(f"distance {d}: {np.sum(dist == d)} pairs, mean cosine {sim[dist == d].mean():.3f}")

    def shared(i, j, n=6):
        w = X[i].multiply(X[j]).toarray().ravel()
        return list(vocab[np.argsort(w)[::-1][:n]])

    far = dist >= 3
    top = np.argsort(sim * far)[::-1][:12]
    rows = []
    print("\nmost similar pairs at network distance >= 3")
    for t in top:
        i, j = iu[0][t], iu[1][t]
        words = shared(i, j)
        rows.append((nodes[i], nodes[j], sim[t], dist[t], words))
        print(f"  {sim[t]:.3f} d={dist[t]}  {short(names[nodes[i]])} <-> {short(names[nodes[j]])}  {words}")

    # cutoff: 99th percentile of all pairs
    p99 = np.percentile(sim, 99)
    print("99th percentile cosine", round(p99, 3))

    # --- figure: cosine by distance, with the far lookalikes highlighted ----------
    fig, ax = plt.subplots(figsize=(9.5, 5.8))
    ds = sorted(set(dist))
    rng = np.random.default_rng(0)
    for d in ds:
        s = sim[dist == d]
        # thin the dense columns for readability
        if len(s) > 2500:
            s = rng.choice(s, 2500, replace=False)
        ax.scatter(d + rng.uniform(-0.28, 0.28, len(s)), s, s=5, color=BLUE, alpha=0.18, linewidth=0)
        ax.plot([d - 0.32, d + 0.32], [sim[dist == d].mean()] * 2, color=INK, lw=2)
    for k, (a, b, c, d, w) in enumerate(rows[:4]):
        ax.scatter(d, c, s=55, color=ORANGE, edgecolor="white", linewidth=1, zorder=4)
        ax.annotate(f"{short(names[a])} ↔ {short(names[b])}", xy=(d, c),
                    xytext=(d + 0.45, 0.30 - k * 0.032), fontsize=9.5, color=INK, va="center",
                    arrowprops=dict(arrowstyle="-", color=INK2, lw=0.7))
    ax.set_xticks(ds)
    ax.set_xticklabels([f"{d}\n({np.sum(dist == d):,} pairs)" for d in ds])
    ax.set_xlabel("clicks apart in the link network")
    ax.set_ylabel("text similarity (TF-IDF cosine)")
    ax.set_title("Pages further apart read less alike, but a few far pairs are near-twins",
                 loc="left", fontsize=12)
    fig.tight_layout(); fig.savefig(OUT / "week6_lookalikes.png", dpi=160); plt.close(fig)
    return rows


if __name__ == "__main__":
    main()
