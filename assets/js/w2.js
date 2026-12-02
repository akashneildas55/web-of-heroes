/* Week 2 widget: grow a preferential-attachment Marvel next to the real one, CCDF updates live. */
(function () {
  const root = document.getElementById("w2");
  if (!root) return;
  const K = window.KIT, REAL = window.WOH_W2.deg, N = REAL.length;
  const BLUE = K.PAL[0], ORANGE = K.PAL[1];
  let m = 5, mode = "pa", deg = [], targets = [], timer = null;

  const stage = root.querySelector(".stage");
  const W = () => stage.clientWidth, H = 380, M = { l: 58, r: 16, t: 14, b: 44 };
  const svg = d3.select(stage).append("svg").attr("height", H);
  const gx = svg.append("g"), gy = svg.append("g");
  const realG = svg.append("g"), modelPath = svg.append("path").attr("fill", "none").attr("stroke", ORANGE).attr("stroke-width", 2.5);
  const modelDots = svg.append("g");
  svg.append("text").attr("class", "xl").attr("text-anchor", "middle").attr("font-size", 12).text("degree k (log)");
  svg.append("text").attr("class", "yl").attr("text-anchor", "middle").attr("font-size", 12).text("share with degree ≥ k (log)");
  const x = d3.scaleLog().domain([1, 160]), y = d3.scaleLog().domain([1 / N * 0.8, 1.05]);

  function ccdf(d) {
    const pos = d.filter(v => v > 0), ks = [...new Set(pos)].sort((a, b) => a - b), n = d.length;
    return ks.map(k => [k, d.filter(v => v >= k).length / n]);
  }
  const realC = ccdf(REAL);

  function axes() {
    const w = W(); svg.attr("width", w);
    x.range([M.l, w - M.r]); y.range([H - M.b, M.t]);
    gx.attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(5, "~s"));
    gy.attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(4, "~g"));
    svg.select(".xl").attr("x", (M.l + w - M.r) / 2).attr("y", H - 8);
    svg.select(".yl").attr("transform", `translate(14,${(H - M.b + M.t) / 2}) rotate(-90)`);
    realG.selectAll("circle").data(realC).join("circle")
      .attr("cx", d => x(d[0])).attr("cy", d => y(d[1])).attr("r", 4.5)
      .attr("fill", BLUE).attr("stroke", "#fff").attr("stroke-width", 1);
    drawModel();
  }

  function reset() {
    stop();
    deg = []; targets = [];
    // seed: a small complete graph on m+1 nodes
    for (let i = 0; i <= m; i++) deg.push(m);
    for (let i = 0; i <= m; i++) for (let j = 0; j < m; j++) targets.push(i);
    drawModel();
  }

  function addNode() {
    if (deg.length >= N) return false;
    const n = deg.length, chosen = new Set();
    while (chosen.size < Math.min(m, n)) {
      const t = mode === "pa" ? targets[Math.floor(Math.random() * targets.length)] : Math.floor(Math.random() * n);
      chosen.add(t);
    }
    deg.push(0);
    for (const t of chosen) { deg[t]++; deg[n]++; targets.push(t, n); }
    return true;
  }

  function drawModel() {
    const c = ccdf(deg);
    modelPath.attr("d", c.length ? d3.line().x(d => x(d[0])).y(d => y(Math.max(d[1], 1 / N * 0.8))).curve(d3.curveStepAfter)(c) : null);
    modelDots.selectAll("circle").data(c).join("circle")
      .attr("cx", d => x(d[0])).attr("cy", d => y(d[1])).attr("r", 2.5).attr("fill", ORANGE);
    const set = (k, v) => root.querySelector(`[data-s="${k}"]`).textContent = v;
    set("n", deg.length);
    set("hub", deg.length ? Math.max(...deg) : 0);
    set("low", deg.filter(v => v < m).length);
    set("lowreal", REAL.filter(v => v < m).length);
    set("edges", targets.length / 2 | 0);
    root.querySelector(".mval").textContent = m;
    root.querySelectorAll(".mtext").forEach(e => e.textContent = m);
  }

  function stop() { if (timer) { cancelAnimationFrame(timer); timer = null; } root.querySelector(".play").textContent = "▶ Grow"; }
  function play() {
    if (timer) return stop();
    if (deg.length >= N) reset();
    root.querySelector(".play").textContent = "❚❚ Pause";
    const speed = +root.querySelector(".speed").value;
    (function tick() {
      let more = true;
      for (let s = 0; s < speed && more; s++) more = addNode();
      drawModel();
      if (more) timer = requestAnimationFrame(tick); else stop();
    })();
  }

  root.querySelector(".play").onclick = play;
  root.querySelector(".step").onclick = () => { stop(); for (let i = 0; i < 10; i++) addNode(); drawModel(); };
  root.querySelector(".reset").onclick = reset;
  root.querySelector(".mslider").oninput = e => { m = +e.target.value; reset(); };
  root.querySelector(".speed").oninput = () => { if (timer) { stop(); play(); } };
  K.pills(root.querySelector(".mode"), v => { mode = v; reset(); });
  window.addEventListener("resize", axes);
  reset(); requestAnimationFrame(axes);
})();
