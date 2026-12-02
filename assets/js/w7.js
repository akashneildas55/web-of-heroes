/* Week 7 widget: pick a page, see which names the text matcher finds, and which are traps. */
(function () {
  const root = document.getElementById("w7");
  if (!root) return;
  const G = window.WOH_GRAPH, Mx = window.WOH_W7.m, K = window.KIT;
  const lookup = K.names(G, root.querySelector("datalist"));
  const list = root.querySelector(".list"), head = root.querySelector(".pick-info");
  let filter = "all", cur = -1;
  const TAG = { both: ["both", "linked + named"], text: ["text", "named, NOT linked"], link: ["link", "linked, NOT named"] };

  function snip(s) {
    return K.esc(s).replace(/\[\[(.+?)\]\]/, "<mark>$1</mark>");
  }
  function show(i) {
    cur = i;
    if (i < 0) { head.textContent = "Pick a page from the list."; list.innerHTML = ""; return; }
    const rows = Mx[i] || [];
    const c = { both: 0, text: 0, link: 0 };
    rows.forEach(r => c[r[1]]++);
    head.innerHTML = `<b>${K.esc(G.full[i])}</b>: <span class="tag both">${c.both} agree</span>` +
      `<span class="tag text">${c.text} text only</span><span class="tag link">${c.link} links only</span>`;
    const order = { text: 0, link: 1, both: 2 };
    const shown = rows.filter(r => filter === "all" || r[1] === filter).sort((a, b) => order[a[1]] - order[b[1]] || b[2] - a[2]);
    list.innerHTML = shown.map(([j, st, hits, shared, s]) => {
      let why = "";
      if (st === "text") why = shared ? "This name belongs to 2–3 different pages." : "Read the sentence: a name trap (a name inside another name or title), a different character with this name, or a real mention that Wikipedia just didn't link.";
      if (st === "link") why = "The link exists, but this exact name never appears in the text (other name, or an infobox/table).";
      return `<li><b>${K.esc(G.full[j])}</b><span class="tag ${TAG[st][0]}">${TAG[st][1]}</span>` +
        (hits ? ` <span class="meta">· named ${hits}×</span>` : "") +
        (why ? `<div class="meta">${why}</div>` : "") +
        (s ? `<div class="snip">${snip(s)}</div>` : "") + `</li>`;
    }).join("") || "<li class='meta'>Nothing in this group.</li>";
  }
  K.pills(root.querySelector(".filter"), v => { filter = v; show(cur); });
  const input = root.querySelector("input");
  const go = () => show(lookup(input.value));
  input.addEventListener("change", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { input.value = b.dataset.pick; go(); });
  input.value = "Human Torch"; go();
})();
