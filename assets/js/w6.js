/* Week 6 widget: pick a hero, compare text twins (TF-IDF) with network neighbours. */
(function () {
  const root = document.getElementById("w6");
  if (!root) return;
  const G = window.WOH_GRAPH, T = window.WOH_W6.twins, K = window.KIT;
  const lookup = K.names(G, root.querySelector("datalist"), i => T[i] !== undefined);
  const twinsEl = root.querySelector(".twins"), nbrEl = root.querySelector(".nbrs"), head = root.querySelector(".pick-info");

  function show(i) {
    if (i < 0 || T[i] === undefined) { head.textContent = "Pick a character from the list (giant component only)."; return; }
    const tw = T[i], nb = [...G.adj[i]].sort((a, b) => G.indeg[b] - G.indeg[a]);
    const far = tw.filter(r => r[2] >= 3).length;
    head.innerHTML = `<b>${K.esc(G.full[i])}</b>: ${nb.length} network neighbours. ` +
      (far ? `<b>${far}</b> of its 6 closest text twins are 3+ clicks away.` : "Its text twins are mostly its neighbours.");
    const max = tw[0][1];
    twinsEl.innerHTML = tw.map(([j, s, d, words]) =>
      `<li><b>${K.esc(G.name[j])}</b>${d >= 3 ? '<span class="tag far">far!</span>' : ""}` +
      `<div style="height:7px;background:#e9e2c8;border-radius:4px;margin:.2rem 0"><div style="height:7px;width:${(s / max * 100).toFixed(0)}%;background:${K.PAL[d >= 3 ? 1 : 0]};border-radius:4px"></div></div>` +
      `<span class="meta">similarity ${s.toFixed(2)} · ${d} click${d > 1 ? "s" : ""} apart · shared: ${words.map(K.esc).join(", ")}</span></li>`).join("");
    const twinSet = new Set(tw.map(r => r[0]));
    nbrEl.innerHTML = nb.length ? nb.slice(0, 12).map(j =>
      `<li>${K.esc(G.name[j])}${twinSet.has(j) ? '<span class="tag both">also a twin</span>' : ""} <span class="meta">· linked by ${G.indeg[j]}</span></li>`).join("") +
      (nb.length > 12 ? `<li class="meta">…and ${nb.length - 12} more</li>` : "") : "<li class='meta'>No neighbours.</li>";
  }
  const input = root.querySelector("input");
  const go = () => show(lookup(input.value));
  input.addEventListener("change", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { input.value = b.dataset.pick; go(); });
  input.value = "Moonglow"; go();
})();
