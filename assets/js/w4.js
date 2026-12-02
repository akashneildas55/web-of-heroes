/* Week 4 widget: switch weighted <-> unweighted communities and watch characters change team. */
(function () {
  const root = document.getElementById("w4");
  if (!root) return;
  const G = window.WOH_GRAPH, D = window.WOH_W4, K = window.KIT;
  const n = D.node.length, idx = new Map(D.node.map((g, i) => [g, i]));
  const stage = root.querySelector(".stage"), tip = K.tip(stage);
  const mover = D.team_w.map((t, i) => t !== D.team_u[i]);
  let mode = "w", t = 1, from = D.xy_w, to = D.xy_w, onlyMovers = false, hover = -1, pts = [], anim = null;

  // legend
  root.querySelector(".legend").innerHTML = D.teams.map((name, k) =>
    `<span><i style="background:${K.PAL[k]}"></i>${K.esc(name)}</span>`).join("");
  root.querySelector('[data-s="movers"]').textContent = mover.filter(Boolean).length;

  const cv = K.canvas(stage, 560, draw);
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  function draw() {
    const { ctx, w, h } = cv, S = K.scaler(w, h, 30), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    pts = D.node.map((_, i) => S(lerp(from[i], to[i], e)));
    const team = mode === "w" ? D.team_w : D.team_u;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = .5;
    for (const [a, b, wt] of D.edges) {
      const i = idx.get(a), j = idx.get(b);
      const same = team[i] === team[j];
      ctx.strokeStyle = same ? K.PAL[team[i]] : "rgba(170,170,170,.18)";
      ctx.globalAlpha = same ? .35 : 1;
      ctx.lineWidth = mode === "w" ? Math.min(3, .4 + wt * .25) : .6;
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < n; i++) {
      const dim = onlyMovers && !mover[i];
      ctx.globalAlpha = dim ? .15 : 1;
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 3 + Math.sqrt(D.wdeg[i]) * .75, 0, 7);
      ctx.fillStyle = K.PAL[team[i]]; ctx.fill();
      ctx.lineWidth = i === hover ? 2.5 : (onlyMovers && mover[i] ? 2 : .8);
      ctx.strokeStyle = i === hover || (onlyMovers && mover[i]) ? K.INK : "#fff"; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // team labels at cluster centres (target layout)
    if (t >= 1) {
      const cx = {}, cn = {};
      for (let i = 0; i < n; i++) { const k = team[i]; cx[k] = cx[k] || [0, 0]; cx[k][0] += pts[i][0]; cx[k][1] += pts[i][1]; cn[k] = (cn[k] || 0) + 1; }
      for (const k in cx) K.label(ctx, D.teams[k], cx[k][0] / cn[k], cx[k][1] / cn[k] - 34, { size: 12, bold: true });
    }
    if (hover >= 0) K.label(ctx, G.name[D.node[hover]], pts[hover][0], pts[hover][1] - 9, { bold: true });
  }
  function switchTo(v) {
    if (v === mode) return;
    from = pts.length ? D.node.map((_, i) => (mode === "w" ? D.xy_w : D.xy_u)[i]) : D.xy_w;
    to = v === "w" ? D.xy_w : D.xy_u; mode = v; t = 0;
    cancelAnimationFrame(anim);
    const t0 = performance.now();
    (function tick(now) { t = Math.min(1, (now - t0) / 900); draw(); if (t < 1) anim = requestAnimationFrame(tick); })(t0);
  }
  K.pills(root.querySelector(".mode"), switchTo);
  root.querySelector(".movers").onchange = e => { onlyMovers = e.target.checked; draw(); };
  cv.c.addEventListener("mousemove", e => {
    const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const i = K.nearest(pts, x, y, 10);
    if (i !== hover) { hover = i; draw(); }
    if (i >= 0) {
      const a = D.teams[D.team_u[i]], b = D.teams[D.team_w[i]];
      tip.show(`<b>${K.esc(G.full[D.node[i]])}</b><br>links counted once: ${K.esc(a)}<br>with weights: ${K.esc(b)}` +
        (a !== b ? "<br><b>⇄ changes team</b>" : ""), x, y);
    } else tip.hide();
  });
  cv.c.addEventListener("mouseleave", () => { hover = -1; tip.hide(); draw(); });
})();
