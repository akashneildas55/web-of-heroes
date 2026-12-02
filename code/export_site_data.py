"""Export small data files for the interactive widgets (assets/data/*.js).

Run after the week scripts:  python code/export_site_data.py
Each file sets one global (window.WOH_...) so pages work from GitHub Pages *and* from file://.
"""
import io
import json
import contextlib
import re
import sys
from pathlib import Path

import networkx as nx
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer

sys.path.insert(0, str(Path(__file__).resolve().parent))
from week1 import load, short  # noqa: E402
from week5 import pages, words  # noqa: E402
import week4  # noqa: E402
import week7  # noqa: E402

SITE = Path(__file__).resolve().parent.parent
OUTD = SITE / "assets" / "data"
OUTD.mkdir(parents=True, exist_ok=True)


def dump(name, var, obj):
    js = f"window.{var} = " + json.dumps(obj, separators=(",", ":"), ensure_ascii=False) + ";\n"
    (OUTD / name).write_text(js, encoding="utf-8")
    print(f"wrote {name}: {len(js)/1024:.0f} KB")


def r(x, d=3):
    return round(float(x), d)


def main():
    G, names = load()
    ids = sorted(G)
    ix = {v: i for i, v in enumerate(ids)}
    U = G.to_undirected()

    # ---------- shared graph + a layout like the week 1 figure -------------------
    comps = sorted(nx.connected_components(U), key=len, reverse=True)
    giant, island = U.subgraph(comps[0]), U.subgraph(comps[1])
    isolates = sorted((n for c in comps[2:] for n in c), key=lambda n: names[n])
    pos = nx.kamada_kawai_layout(giant)
    pos = nx.spring_layout(giant, pos=pos, k=0.12, iterations=60, seed=7)
    xs = np.array([p[0] for p in pos.values()]); ys = np.array([p[1] for p in pos.values()])
    right = xs.max() + 0.35
    ipos = nx.circular_layout(island, scale=0.16, center=(right + 0.18, ys.max() - 0.3))
    pos.update(ipos)
    for i, n in enumerate(isolates):
        pos[n] = (right + (i % 3) * 0.14, ys.min() + 0.5 - (i // 3) * 0.12)
    P = np.array([pos[v] for v in ids])
    P = (P - P.min(0)) / (P.max(0) - P.min(0))
    nodes = pd.read_csv("https://sunelehmann.com/socialgraphs2026-web/data/week1_nodes.tsv", sep="\t",
                        comment="#", quoting=3, storage_options={"User-Agent": "socialgraphs-course-student-script"})
    url = dict(zip(nodes.node_id, nodes.url))
    part = {v: 0 for v in giant}; part.update({v: 1 for v in island}); part.update({v: 2 for v in isolates})
    dump("graph.js", "WOH_GRAPH", {
        "id": ids,
        "name": [short(names[v]) for v in ids],
        "full": [names[v] for v in ids],
        "url": [url[v] for v in ids],
        "indeg": [G.in_degree(v) for v in ids],
        "outdeg": [G.out_degree(v) for v in ids],
        "out": [[ix[w] for w in G.successors(v)] for v in ids],
        "adj": [[ix[w] for w in U[v]] for v in ids],
        "xy": [[r(x), r(y)] for x, y in P],
        "part": [part[v] for v in ids],
    })

    # ---------- week 2: real undirected degrees ----------------------------------
    dump("w2.js", "WOH_W2", {"deg": [U.degree(v) for v in ids], "edges": U.number_of_edges()})

    # ---------- week 4: communities, weighted and unweighted, two group layouts --
    with contextlib.redirect_stdout(io.StringIO()):
        week4.main()
    cm = pd.read_csv(SITE / "data" / "week4_communities.csv")
    W = week4.weighted_undirected(G)
    gW = W.subgraph(max(nx.connected_components(W), key=len)).copy()
    wdeg = dict(gW.degree(weight="weight"))
    team_names = {"Wolverine_(character)": "X-Men", "Hulk": "Hulk's world", "Spider-Man": "Spider family",
                  "Scarlet_Witch": "Avengers & Invaders", "Quasar_(character)": "Cosmic",
                  "Doctor_Strange": "Supernatural", "Iron_Fist_(character)": "Street level",
                  "Black_Widow_(Natasha_Romanova)": "Spies & machines"}
    wl = dict(zip(cm.node, cm.weighted)); ul = dict(zip(cm.node, cm.unweighted))
    # name weighted communities by their top member
    wname = {}
    for c in sorted(set(wl.values())):
        mem = [v for v in wl if wl[v] == c]
        wname[c] = team_names.get(max(mem, key=lambda v: wdeg[v]), f"Group {c}")
    # name unweighted communities after the weighted community they overlap most
    uname = {}
    for c in sorted(set(ul.values())):
        mem = [v for v in ul if ul[v] == c]
        best = pd.Series([wl[v] for v in mem]).value_counts().idxmax()
        uname[c] = wname[best]
    print("unweighted names:", uname)
    # colour index = weighted community index; unweighted inherits its matched name's colour
    name_to_col = {n: c for c, n in wname.items()}

    def group_layout(lab, nm):
        groups = sorted(set(lab.values()), key=lambda c: name_to_col[nm[c]])
        K = 8
        out = {}
        for c in groups:
            k = name_to_col[nm[c]]
            ang = np.pi / 2 - 2 * np.pi * k / K
            centre = np.array([np.cos(ang), np.sin(ang)]) * 2.6
            mem = [v for v in lab if lab[v] == c]
            p = nx.spring_layout(gW.subgraph(mem), weight="weight", k=0.35, iterations=150, seed=4)
            for v, xy in p.items():
                out[v] = centre + np.asarray(xy) * 0.8
        return out

    LW, LU = group_layout(wl, wname), group_layout(ul, uname)
    g_ids = sorted(gW)
    allp = np.array([LW[v] for v in g_ids] + [LU[v] for v in g_ids])
    lo, hi = allp.min(0), allp.max(0)
    norm = lambda p: [r((p[0] - lo[0]) / (hi[0] - lo[0])), r((p[1] - lo[1]) / (hi[1] - lo[1]))]
    dump("w4.js", "WOH_W4", {
        "node": [ix[v] for v in g_ids],
        "team_w": [name_to_col[wname[wl[v]]] for v in g_ids],
        "team_u": [name_to_col[uname[ul[v]]] for v in g_ids],
        "xy_w": [norm(LW[v]) for v in g_ids],
        "xy_u": [norm(LU[v]) for v in g_ids],
        "teams": [wname[c] for c in sorted(wname, key=lambda c: name_to_col[wname[c]])],
        "edges": [[ix[a], ix[b], int(d["weight"])] for a, b, d in gW.edges(data=True)],
        "wdeg": [int(wdeg[v]) for v in g_ids],
    })

    # ---------- week 5: words vs in-degree ---------------------------------------
    Ptext = pages()
    L = np.array([len(words(Ptext[v])) for v in ids])
    k = np.array([G.in_degree(v) for v in ids])
    b, a = np.polyfit(np.log10(k + 1), np.log10(L), 1)
    dump("w5.js", "WOH_W5", {"words": L.tolist(), "a": r(a, 4), "b": r(b, 4)})

    # ---------- week 6: text twins ------------------------------------------------
    gset = comps[0]
    gids = [v for v in ids if v in gset]
    vec = TfidfVectorizer(stop_words="english", min_df=2, max_df=0.5, sublinear_tf=True,
                          token_pattern=r"(?u)\b[A-Za-z][A-Za-z\-']+\b")
    X = vec.fit_transform([Ptext[v] for v in gids])
    S = (X @ X.T).toarray(); np.fill_diagonal(S, 0)
    vocab = np.array(vec.get_feature_names_out())
    D = dict(nx.all_pairs_shortest_path_length(U.subgraph(gset)))
    twins = {}
    for i, v in enumerate(gids):
        top = np.argsort(S[i])[::-1][:6]
        row = []
        for j in top:
            w = X[i].multiply(X[gids.index(gids[j])]).toarray().ravel()
            row.append([ix[gids[j]], r(S[i, j]), D[v][gids[j]], list(vocab[np.argsort(w)[::-1][:4]])])
        twins[ix[v]] = row
    dump("w6.js", "WOH_W6", {"twins": twins})

    # ---------- week 7: name matches per page --------------------------------------
    with contextlib.redirect_stdout(io.StringIO()):
        res = week7.main()
    label, shared = res["label"], res["shared"]
    L7, M7 = res["L"], res["M"]
    matches = {}
    for a_ in ids:
        rows = []
        text = Ptext[a_]
        targets = {b_ for (x, b_) in M7 if x == a_} | {b_ for (x, b_) in L7 if x == a_}
        for b_ in sorted(targets, key=lambda t: label[t]):
            inL, inM = (a_, b_) in L7, (a_, b_) in M7
            status = "both" if inL and inM else ("link" if inL else "text")
            snip = ""
            if inM:
                m = re.search(r"(?<![A-Za-z\-])" + re.escape(label[b_]) + r"(?![A-Za-z\-])", text)
                s0, s1 = max(0, m.start() - 70), min(len(text), m.end() + 70)
                snip = ("…" if s0 else "") + text[s0:m.start()] + "[[" + text[m.start():m.end()] + "]]" + \
                       text[m.end():s1] + ("…" if s1 < len(text) else "")
                snip = re.sub(r"\s+", " ", snip)
            rows.append([ix[b_], status, res["hits"].get((a_, b_), 0), 1 if label[b_] in shared else 0, snip])
        matches[ix[a_]] = rows
    dump("w7.js", "WOH_W7", {"m": matches})


if __name__ == "__main__":
    main()
