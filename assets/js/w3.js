/* Week 3 widgets: (a) six degrees of Spider-Man drawn on the network, (b) knock out the hubs. */
(function () {
  const G = window.WOH_GRAPH, K = window.KIT, N = G.id.length;
  const BLUE = K.PAL[0], ORANGE = K.PAL[1], AQUA = K.PAL[2];
  const SPIDEY = G.id.indexOf("Spider-Man");

  // ---------------- (a) chain finder ----------------
  const ra = document.getElementById("w3a");
  if (ra) {
    const stage = ra.querySelector(".stage"), chainEl = ra.querySelector(".chain"), verdict = ra.querySelector(".verdict");
    const lookup = K.names(G, ra.querySelector("datalist"));
    const tip = K.tip(stage);
    let path = null, pts = [], hover = -1;
    function bfs(s) {
      const prev = new Array(N).fill(-2); prev[s] = -1; const q = [s];
      while (q.length) {
        const v = q.shift();
        if (v === SPIDEY) { const p = []; for (let x = v; x !== -1; x = prev[x]) p.unshift(x); return p; }
        for (const w of G.out[v]) if (prev[w] === -2) { prev[w] = v; q.push(w); }
      }
      return null;
    }
    const cv = K.canvas(stage, 460, draw);
    function draw() {
      const { ctx, w, h } = cv; pts = G.xy.map(K.scaler(w, h, 26));
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(160,160,160,.15)"; ctx.lineWidth = .6; ctx.beginPath();
      for (let i = 0; i < N; i++) for (const j of G.out[i]) { ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); }
      ctx.stroke();
      const on = new Set(path || []);
      for (let i = 0; i < N; i++) {
        ctx.globalAlpha = path && !on.has(i) ? .25 : .9;
        ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], i === SPIDEY ? 9 : 3.2, 0, 7);
        ctx.fillStyle = i === SPIDEY ? "#e63946" : BLUE; ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (path) {
        ctx.lineWidth = 4; ctx.strokeStyle = K.INK; ctx.beginPath();
        path.forEach((v, k) => k ? ctx.lineTo(...pts[v]) : ctx.moveTo(...pts[v])); ctx.stroke();
        ctx.lineWidth = 2.2; ctx.strokeStyle = "#ffd23f"; ctx.stroke();
        path.forEach((v, k) => {
          ctx.beginPath(); ctx.arc(pts[v][0], pts[v][1], 7, 0, 7);
          ctx.fillStyle = k === 0 ? "#ffd23f" : v === SPIDEY ? "#e63946" : "#fff"; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = K.INK; ctx.stroke();
          K.label(ctx, `${k}. ${G.name[v]}`, pts[v][0], pts[v][1] - 10, { bold: true });
        });
      } else K.label(ctx, "Spider-Man", pts[SPIDEY][0], pts[SPIDEY][1] - 12, { bold: true });
    }
    function show(i) {
      chainEl.innerHTML = ""; verdict.textContent = "";
      if (i < 0) { path = null; verdict.textContent = "No character with that name. Pick one from the list."; return draw(); }
      path = bfs(i);
      if (!path) {
        verdict.textContent = G.out[i].length === 0
          ? `${G.full[i]}'s page links to no other character, so there's no way out.`
          : `${G.full[i]} is stuck on an island: its links never lead to Spider-Man.`;
        path = [i]; draw(); return;
      }
      path.forEach((v, k) => {
        if (k) { const a = document.createElement("span"); a.className = "arrow"; a.textContent = "→"; chainEl.appendChild(a); }
        const c = document.createElement("span");
        c.className = "chip" + (k === 0 ? " start" : "") + (v === SPIDEY ? " end" : "");
        c.textContent = G.name[v]; chainEl.appendChild(c);
      });
      const n = path.length - 1;
      verdict.textContent = n === 0 ? "That is Spider-Man." : `${n} click${n > 1 ? "s" : ""} to Spider-Man.`;
      draw();
    }
    const input = ra.querySelector("input");
    const go = () => show(lookup(input.value));
    ra.querySelector(".go").onclick = go;
    input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    const far = ["Thena", "Thin_Man_(character)", "Mahr_Vehl"].map(s => G.id.indexOf(s)); let k = 0;
    ra.querySelector(".far").onclick = () => { const i = far[k++ % far.length]; input.value = G.full[i]; show(i); };
    ra.querySelector(".rand").onclick = () => { const i = Math.floor(Math.random() * N); input.value = G.full[i]; show(i); };
    cv.c.addEventListener("mousemove", e => {
      const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      hover = K.nearest(pts, x, y, 10);
      if (hover >= 0) tip.show(`<b>${K.esc(G.full[hover])}</b><br>click to find the chain`, x, y); else tip.hide();
      cv.c.style.cursor = hover >= 0 ? "pointer" : "default";
    });
    cv.c.addEventListener("mouseleave", () => tip.hide());
    cv.c.addEventListener("click", () => { if (hover >= 0) { input.value = G.full[hover]; show(hover); } });
    input.value = "Thena"; requestAnimationFrame(() => show(G.id.indexOf("Thena")));
  }

  // ---------------- (b) knock out the hubs ----------------
  const rb = document.getElementById("w3b");
  if (rb) {
    const stage = rb.querySelector(".stage");
    let order = "fame", removed = [], curve = [], timer = null, randOrder = [];
    const removedSet = new Set();
    function giant() {
      const seen = new Uint8Array(N); let best = [], comp;
      for (let s = 0; s < N; s++) {
        if (seen[s] || removedSet.has(s)) continue;
        comp = [s]; seen[s] = 1;
        for (let q = 0; q < comp.length; q++) for (const w of G.adj[comp[q]])
          if (!seen[w] && !removedSet.has(w)) { seen[w] = 1; comp.push(w); }
        if (comp.length > best.length) best = comp;
      }
      return new Set(best);
    }
    function next() {
      if (order === "random") return randOrder[removed.length];
      let best = -1;
      for (let i = 0; i < N; i++) if (!removedSet.has(i) && (best < 0 || G.indeg[i] > G.indeg[best])) best = i;
      return best;
    }
    const cv = K.canvas(stage, 400, draw);
    const chart = d3.select(rb.querySelector(".curve")).append("svg").attr("height", 160);
    let gset = giant();
    function draw() {
      const { ctx, w, h } = cv, pts = G.xy.map(K.scaler(w, h, 22));
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(160,160,160,.22)"; ctx.lineWidth = .6; ctx.beginPath();
      for (let i = 0; i < N; i++) if (!removedSet.has(i)) for (const j of G.adj[i]) if (j > i && !removedSet.has(j)) { ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); }
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        const [x, y] = pts[i];
        if (removedSet.has(i)) {
          ctx.strokeStyle = "#e63946"; ctx.lineWidth = 2; ctx.beginPath();
          ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke();
          continue;
        }
        ctx.beginPath(); ctx.arc(x, y, 2.5 + Math.sqrt(G.indeg[i]) * .9, 0, 7);
        ctx.fillStyle = gset.has(i) ? BLUE : ORANGE; ctx.fill();
      }
      const last = removed[removed.length - 1];
      if (last !== undefined) K.label(ctx, "✗ " + G.name[last], pts[last][0], pts[last][1] - 10, { bold: true });
      drawCurve();
      rb.querySelector('[data-s="gone"]').textContent = removed.length;
      rb.querySelector('[data-s="giant"]').textContent = Math.round(gset.size / N * 100) + "%";
      rb.querySelector('[data-s="cut"]').textContent = N - removed.length - gset.size;
    }
    function drawCurve() {
      const w = rb.querySelector(".curve").clientWidth, H = 160, M = { l: 40, r: 10, t: 10, b: 28 };
      chart.attr("width", w);
      const x = d3.scaleLinear([0, 60], [M.l, w - M.r]), y = d3.scaleLinear([0, 1], [H - M.b, M.t]);
      chart.selectAll(".ax").remove();
      chart.append("g").attr("class", "ax").attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(6));
      chart.append("g").attr("class", "ax").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(3, "%"));
      chart.append("path").attr("class", "ax").attr("d", d3.line()([[x(0), y(1)], [x(60), y(1 - 60 / N)]]))
        .attr("stroke", "#888").attr("stroke-dasharray", "4 3").attr("fill", "none");
      chart.append("path").attr("class", "ax").datum(curve).attr("fill", "none").attr("stroke", order === "random" ? AQUA : ORANGE)
        .attr("stroke-width", 2.5).attr("d", d3.line().x((d, i) => x(i)).y(d => y(d)));
      chart.append("text").attr("class", "ax").attr("x", w - M.r).attr("y", H - 2).attr("text-anchor", "end").attr("font-size", 11).text("characters removed");
    }
    function reset() {
      stop(); removed = []; removedSet.clear();
      randOrder = d3.shuffle(d3.range(N));
      gset = giant(); curve = [gset.size / N]; draw();
    }
    function step() {
      if (removed.length >= 60) return false;
      const v = next(); removed.push(v); removedSet.add(v);
      gset = giant(); curve.push(gset.size / N); return true;
    }
    function stop() { clearInterval(timer); timer = null; rb.querySelector(".play").textContent = "▶ Knock out"; }
    rb.querySelector(".play").onclick = () => {
      if (timer) return stop();
      if (removed.length >= 60) reset();
      rb.querySelector(".play").textContent = "❚❚ Pause";
      timer = setInterval(() => { const more = step(); draw(); if (!more) stop(); }, 180);
    };
    rb.querySelector(".step").onclick = () => { stop(); step(); draw(); };
    rb.querySelector(".reset").onclick = reset;
    K.pills(rb.querySelector(".order"), v => { order = v; reset(); });
    window.addEventListener("resize", drawCurve);
    reset();
  }
})();
