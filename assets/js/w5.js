/* Week 5 widget: words vs fame. Hover any dot, search a hero, click to open the Wikipedia page. */
(function () {
  const root = document.getElementById("w5");
  if (!root) return;
  const G = window.WOH_GRAPH, D = window.WOH_W5, K = window.KIT, N = G.id.length;
  const stage = root.querySelector(".stage"), tip = K.tip(stage);
  const lookup = K.names(G, root.querySelector("datalist"));
  const pred = i => Math.pow(10, D.a + D.b * Math.log10(G.indeg[i] + 1));
  const ratio = i => D.words[i] / pred(i);
  const H = 420, M = { l: 62, r: 16, t: 14, b: 44 };
  const svg = d3.select(stage).append("svg").attr("height", H);
  const x = d3.scaleLog().domain([1, 130]), y = d3.scaleLog().domain([150, 18000]);
  const col = d3.scaleDiverging([Math.log(0.2), 0, Math.log(5)], d3.piecewise(d3.interpolateRgb, ["#257de0", "#c4c4c4", "#f47230"]));
  let pick = -1;

  function draw() {
    const w = stage.clientWidth; svg.attr("width", w); svg.selectAll("*").remove();
    x.range([M.l, w - M.r]); y.range([H - M.b, M.t]);
    svg.append("g").attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(5, "~s"));
    svg.append("g").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5, "~s"));
    svg.append("text").attr("x", (M.l + w) / 2).attr("y", H - 8).attr("text-anchor", "middle").attr("font-size", 12).text("pages linking here + 1 (log)");
    svg.append("text").attr("transform", `translate(14,${H / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("font-size", 12).text("words on the page (log)");
    const xs = d3.range(0, Math.log10(130), .05);
    svg.append("path").attr("d", d3.line()(xs.map(v => [x(Math.pow(10, v)), y(Math.pow(10, D.a + D.b * v))])))
      .attr("fill", "none").attr("stroke", "#555").attr("stroke-dasharray", "5 4").attr("stroke-width", 1.5);
    const jitter = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.09;
    svg.append("g").selectAll("circle").data(d3.range(N)).join("circle")
      .attr("cx", i => x((G.indeg[i] + 1) * (1 + jitter(i)))).attr("cy", i => y(D.words[i]))
      .attr("r", i => i === pick ? 9 : 5).attr("fill", i => col(Math.log(ratio(i))))
      .attr("stroke", i => i === pick ? "#141414" : "#fff").attr("stroke-width", i => i === pick ? 3 : 1)
      .attr("opacity", i => pick < 0 || i === pick ? .9 : .35)
      .style("cursor", "pointer")
      .on("mousemove", (ev, i) => {
        const [mx, my] = d3.pointer(ev, stage);
        const r = ratio(i);
        tip.show(`<b>${K.esc(G.full[i])}</b><br>${D.words[i].toLocaleString()} words · linked by ${G.indeg[i]}<br>` +
          (r >= 1 ? `<b>${r.toFixed(1)}×</b> more words than fame predicts` : `only <b>${(r * 100).toFixed(0)}%</b> of the words fame predicts`) +
          `<br><span class="note">click to open Wikipedia</span>`, mx, my);
      })
      .on("mouseleave", () => tip.hide())
      .on("click", (ev, i) => window.open(G.url[i], "_blank", "noopener"));
    if (pick >= 0) {
      const r = ratio(pick);
      root.querySelector(".pick-info").innerHTML = `<b>${K.esc(G.full[pick])}</b>: ${D.words[pick].toLocaleString()} words, linked by ${G.indeg[pick]}. ` +
        (r >= 1 ? `That's <b>${r.toFixed(1)}×</b> what its fame predicts.` : `That's only <b>${(r * 100).toFixed(0)}%</b> of what its fame predicts.`);
    }
  }
  const input = root.querySelector("input");
  const go = () => { pick = lookup(input.value); draw(); };
  input.addEventListener("change", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
    input.value = b.dataset.pick; go();
  });
  window.addEventListener("resize", draw);
  requestAnimationFrame(draw);
})();
