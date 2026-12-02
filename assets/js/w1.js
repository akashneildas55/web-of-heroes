/* Week 1 widget: explore the network. Hover for names, click to light up who links in / out. */
(function () {
  const root = document.getElementById("w1");
  if (!root) return;
  const G = window.WOH_GRAPH, K = window.KIT, N = G.id.length;
  const stage = root.querySelector(".stage");
  const info = root.querySelector(".pick-info");
  let sizeBy = "in", sel = -1, hover = -1, pts = [];
  const tip = K.tip(stage);
  const BLUE = K.PAL[0], ORANGE = K.PAL[1], AQUA = K.PAL[2];
  const lookup = K.names(G, root.querySelector("datalist"));
  const isIn = new Set(), isOut = new Set();
  const hubs = G.indeg.map((d, i) => i).sort((a, b) => G.indeg[b] - G.indeg[a]).slice(0, 6);

  const d3mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const radius = i => {
    const d = sizeBy === "in" ? G.indeg[i] : G.outdeg[i] * 3.2;
    return 2.6 + Math.sqrt(d) * 1.35;
  };

  const cv = K.canvas(stage, 540, draw);
  function draw() {
    const { ctx, w, h } = cv;
    const S = K.scaler(w, h, 24);
    pts = G.xy.map(S);
    ctx.clearRect(0, 0, w, h);
    // edges
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = sel < 0 ? "rgba(150,150,150,.28)" : "rgba(170,170,170,.12)";
    ctx.beginPath();
    for (let i = 0; i < N; i++) for (const j of G.out[i]) { ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); }
    ctx.stroke();
    if (sel >= 0) {
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = BLUE; ctx.beginPath();
      for (let i = 0; i < N; i++) if (G.out[i].includes(sel)) { ctx.moveTo(...pts[i]); ctx.lineTo(...pts[sel]); }
      ctx.stroke();
      ctx.strokeStyle = ORANGE; ctx.beginPath();
      for (const j of G.out[sel]) { ctx.moveTo(...pts[sel]); ctx.lineTo(...pts[j]); }
      ctx.stroke();
    }
    // nodes
    for (let i = 0; i < N; i++) {
      let col = G.part[i] === 0 ? BLUE : G.part[i] === 1 ? ORANGE : AQUA;
      let alpha = 1;
      if (sel >= 0 && i !== sel) {
        if (isIn.has(i) && isOut.has(i)) col = "#7b3fe4";
        else if (isIn.has(i)) col = BLUE;
        else if (isOut.has(i)) col = ORANGE;
        else alpha = 0.18;
      }
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], radius(i), 0, 7);
      ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = i === sel || i === hover ? 2.5 : 0.8; ctx.strokeStyle = i === sel || i === hover ? K.INK : "#fff";
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // labels: hubs (when nothing selected) or the selection
    if (sel >= 0) K.label(ctx, G.name[sel], pts[sel][0], pts[sel][1] - radius(sel) - 3, { bold: true });
    else {
      // hub labels spread round the giant component, with pointer lines
      const gi = G.part.map((p, i) => p === 0 ? i : -1).filter(i => i >= 0);
      const cx = d3mean(gi.map(i => pts[i][0])), cy = d3mean(gi.map(i => pts[i][1]));
      const R = Math.min(w * 0.3, h * 0.42);
      const ord = [...hubs].sort((a, b) => Math.atan2(pts[a][1] - cy, pts[a][0] - cx) - Math.atan2(pts[b][1] - cy, pts[b][0] - cx));
      ord.forEach((i, k) => {
        const ang = -Math.PI / 2 + k * 2 * Math.PI / ord.length + 0.35;
        const lx = cx + R * Math.cos(ang), ly = cy + R * Math.sin(ang);
        ctx.strokeStyle = K.INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(lx, ly + 4); ctx.stroke();
        K.label(ctx, `${G.name[i]} (${G.indeg[i]})`, lx, ly + 8, { bold: true });
      });
    }
    // island caption, kept inside the canvas
    const isl = G.part.map((p, i) => p === 1 ? i : -1).filter(i => i >= 0);
    if (isl.length) {
      const ix = d3mean(isl.map(i => pts[i][0])), iy = Math.min(...isl.map(i => pts[i][1]));
      ctx.font = "700 12px system-ui"; ctx.fillStyle = K.INK; ctx.textAlign = "center";
      ctx.fillText("Morituri island", Math.min(w - 50, ix), Math.max(14, iy - 12));
    }
  }

  function select(i) {
    sel = i; isIn.clear(); isOut.clear();
    if (i >= 0) {
      for (let k = 0; k < N; k++) if (G.out[k].includes(i)) isIn.add(k);
      for (const j of G.out[i]) isOut.add(j);
      const ins = [...isIn].sort((a, b) => G.indeg[b] - G.indeg[a]);
      info.innerHTML = `<b>${K.esc(G.full[i])}</b>: <span style="color:${BLUE}">●</span> linked to by <b>${isIn.size}</b>, ` +
        `<span style="color:${ORANGE}">●</span> links out to <b>${isOut.size}</b>.` +
        (isIn.size + isOut.size === 0 ? " A loner: no links at all." : "") +
        (ins.length ? `<br><span class="note">Biggest fans: ${ins.slice(0, 5).map(k => K.esc(G.name[k])).join(", ")}</span>` : "") +
        ` <a href="${G.url[i]}" target="_blank" rel="noopener">Wikipedia ↗</a>`;
    } else info.innerHTML = "Click any dot, or type a name.";
    draw();
  }

  cv.c.addEventListener("mousemove", e => {
    const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const i = K.nearest(pts, x, y, 14);
    if (i !== hover) { hover = i; draw(); }
    if (i >= 0) tip.show(`<b>${K.esc(G.full[i])}</b><br>linked to by ${G.indeg[i]} · links out to ${G.outdeg[i]}`, x, y);
    else tip.hide();
    cv.c.style.cursor = i >= 0 ? "pointer" : "default";
  });
  cv.c.addEventListener("mouseleave", () => { hover = -1; tip.hide(); draw(); });
  cv.c.addEventListener("click", e => {
    const r = cv.c.getBoundingClientRect();
    const i = K.nearest(pts, e.clientX - r.left, e.clientY - r.top, 14);
    select(i === sel ? -1 : i);
  });
  K.pills(root.querySelector(".size-by"), v => { sizeBy = v; draw(); });
  const input = root.querySelector("input");
  const go = () => { const i = lookup(input.value); if (i >= 0) select(i); };
  input.addEventListener("change", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  root.querySelector(".clear").onclick = () => { input.value = ""; select(-1); };
  select(-1);
})();
