/* Flying heroes: one original silhouette per week crosses the page once, left to right.
   Our own simple drawings (no Marvel artwork). Skipped when the reader prefers reduced motion.
   Usage: <body data-week="1"> ... <script src="../assets/js/heroes.js"></script> */
(function () {
  const week = document.body.dataset.week;
  if (!week) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const NS = "http://www.w3.org/2000/svg";
  const INK = "#141414";
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  // A limb drawn twice: thick ink underneath, colour on top = comic outline
  const limb = (g, pts, w, col) => {
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ");
    el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  };
  const head = (g, x, y, r, col) => el("circle", { cx: x, cy: y, r, fill: col, stroke: INK, "stroke-width": 3 }, g);
  const rot = (g, a, x, y) => g.setAttribute("transform", `rotate(${a} ${x} ${y})`);
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // ---------- generic running figure (facing right), returns animate(phase) ----------
  function runner(g, o) {
    const c = o.color, s = o.skin || c;
    const legB = el("g", {}, g), armB = el("g", {}, g);
    limb(legB, [[75, 95], [58, 122], [40, 134]], 14, o.dark || c);
    limb(armB, [[86, 52], [66, 70], [54, 58]], 11, s);
    limb(g, [[90, 46], [76, 95]], 24, c);                       // torso
    if (o.cape) {
      const cape = el("path", { d: "M88 46 C60 60 40 90 20 104 L44 108 C60 96 70 80 80 70 Z", fill: o.cape, stroke: INK, "stroke-width": 3 }, g);
      g.insertBefore(cape, g.firstChild);
    }
    head(g, 98, 30, 14, o.headCol || s);
    if (o.hair) el("path", { d: "M88 22 L80 4 L94 17 L100 15 L108 0 L109 20 Z", fill: INK }, g);
    if (o.mask) el("path", { d: "M90 27 Q100 22 111 27 L110 33 Q100 29 91 33 Z", fill: o.mask, stroke: INK, "stroke-width": 1.5 }, g);
    const legF = el("g", {}, g), armF = el("g", {}, g);
    limb(legF, [[76, 95], [96, 122], [90, 152]], 14, o.dark || c);
    limb(armF, [[90, 52], [110, 72], [130, 62]], 11, s);
    if (o.claws) for (const dy of [-8, 0, 8])
      el("path", { d: `M131 ${62 + dy / 3} L156 ${55 + dy}`, stroke: "#5b6670", "stroke-width": 3.5, "stroke-linecap": "round" }, armF);
    if (o.streaks) for (let i = 0; i < 5; i++)
      el("path", { d: `M${-10 - i * 14} ${40 + i * 18} L${40 - i * 6} ${40 + i * 18}`, stroke: o.streaks, "stroke-width": 5, "stroke-linecap": "round", opacity: .8 - i * .12 }, g);
    return ph => {
      const a = Math.sin(ph) * 34;
      rot(legF, a, 76, 95); rot(legB, -a, 75, 95);
      rot(armF, -a * .7, 90, 52); rot(armB, a * .7, 86, 52);
    };
  }

  // ---------- horizontal flyer (facing right) ----------
  function flyer(g, o) {
    const c = o.color;
    if (o.cape) {
      o.capeEl = el("path", { d: "M120 58 C90 40 60 44 18 30 C40 56 30 70 10 84 C50 78 85 80 116 72 Z", fill: o.cape, stroke: INK, "stroke-width": 3 }, g);
    }
    limb(g, [[78, 66], [44, 70], [18, 74]], 15, o.dark || c);      // legs
    limb(g, [[80, 62], [44, 64], [20, 64]], 13, o.dark || c);
    limb(g, [[124, 60], [78, 66]], 22, c);                            // torso
    limb(g, [[126, 56], [150, 50], [166, 46]], 10, c);                // reaching arm
    head(g, 138, 46, 13, o.headCol || c);
    if (o.face) el("path", { d: "M134 41 L148 41 L146 52 L136 52 Z", fill: o.face, stroke: INK, "stroke-width": 2 }, g);
    if (o.flames) {
      o.flameEls = [[14, 74], [16, 64]].map(([x, y]) =>
        el("path", { d: `M${x} ${y - 6} L${x - 34} ${y} L${x} ${y + 6} Z`, fill: "#ffb703", stroke: "#e85d04", "stroke-width": 2.5 }, g));
    }
    return ph => {
      if (o.capeEl) o.capeEl.setAttribute("transform", `skewY(${Math.sin(ph * 1.6) * 5})`);
      if (o.flameEls) o.flameEls.forEach((f, i) => f.setAttribute("transform",
        `translate(14 0) scale(${0.7 + 0.3 * Math.sin(ph * 3 + i)} 1) translate(-14 0)`));
    };
  }

  // ---------- comic burst ("THOOM!") ----------
  function burst(parent, before, text, fill) {
    const b = el("g", { opacity: 0 });
    parent.insertBefore(b, before);
    const pts = [];
    for (let k = 0; k < 18; k++) {
      const r = k % 2 ? 58 : 98, a = k * Math.PI / 9;
      pts.push(`${(Math.cos(a) * r * 1.35).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
    }
    el("polygon", { points: pts.join(" "), fill, stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }, b);
    const tx = el("text", { x: 0, y: 14, "text-anchor": "middle", "font-family": "Bangers, Impact, sans-serif",
      "font-size": 44, fill: "#fff", stroke: INK, "stroke-width": 2.5, "paint-order": "stroke" }, b);
    tx.textContent = text;
    return b;
  }
  const showBurst = (b, x, y, s, o) => { b.setAttribute("transform", `translate(${x} ${y}) scale(${s})`); b.setAttribute("opacity", o); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const clamp01 = u => Math.max(0, Math.min(1, u));

  // ---------- the cast ----------
  const H = {
    // Week 1: web-swinger on three swings
    1: { dur: 3600, top: 0, size: 160, build(g, wrap, outer) {
        const web = el("line", { stroke: INK, "stroke-width": 2.5 });
        wrap.insertBefore(web, outer);
        const c = "#e63946", blue = "#1e5fd6";
        limb(g, [[0, 0], [6, 30]], 9, c);                       // web arm
        limb(g, [[4, 74], [-14, 96], [-30, 98]], 12, blue);
        limb(g, [[8, 34], [4, 74]], 20, c);
        limb(g, [[4, 74], [22, 94], [16, 114]], 12, blue);
        limb(g, [[10, 42], [28, 56], [38, 46]], 9, c);
        head(g, 16, 24, 12, c);
        el("ellipse", { cx: 12, cy: 23, rx: 3.6, ry: 5.5, fill: "#fff", stroke: INK, "stroke-width": 1.5, transform: "rotate(-20 12 23)" }, g);
        el("ellipse", { cx: 21, cy: 23, rx: 3.6, ry: 5.5, fill: "#fff", stroke: INK, "stroke-width": 1.5, transform: "rotate(20 21 23)" }, g);
        this.web = web;
      },
      frame(g, t, W, Hh) {
        const swings = 3, L = Math.min(260, Hh * 0.38), span = (W + 360) / swings;
        const k = Math.min(swings - 1, Math.floor(t * swings)), u = t * swings - k;
        const ax = -180 + span * (k + 0.5), th = (-55 + 110 * ease(u)) * Math.PI / 180;
        const x = ax + L * Math.sin(th), y = L * Math.cos(th) + 10;
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${-th * 180 / Math.PI})`);
        this.web.setAttribute("x1", ax); this.web.setAttribute("y1", -5);
        this.web.setAttribute("x2", x); this.web.setAttribute("y2", y);
      } },
    // Week 2: green giant drops from the sky, lands with THOOM!, then leaps out to the top-right
    2: { dur: 3800, top: 0, size: 190, build(g, wrap, outer) {
        const c = "#2f9e44", pants = "#6741d9";
        const legB = el("g", {}, g); limb(legB, [[70, 100], [54, 128], [46, 156]], 22, pants);
        limb(g, [[78, 48], [70, 100]], 44, c);
        head(g, 92, 30, 13, c);
        el("path", { d: "M84 24 L101 26", stroke: INK, "stroke-width": 3 }, g);
        const legF = el("g", {}, g); limb(legF, [[72, 100], [92, 128], [96, 156]], 22, pants);
        const arm = el("g", {}, g); limb(arm, [[88, 52], [112, 80], [120, 104]], 18, c);
        head(arm, 121, 108, 12, c);
        this.parts = { legF, legB, arm };
        this.burst = burst(wrap, outer, "THOOM!", "#ffd23f");
      },
      frame(g, t, W, Hh) {
        const S = SCALE, cx = 85 * S, feet = 156 * S;
        const landX = W * 0.5, ground = Hh * 0.62;              // where the feet touch down
        let x = landX, y, sy = 1, rotA = 0, armA = 0, legA = 0;
        if (t < 0.22) {                                         // falling, fists up
          const u = t / 0.22; y = lerp(-feet - 60, ground, u * u); armA = -150; legA = 10;
        } else if (t < 0.55) {                                  // impact: squash, shake, burst
          const u = (t - 0.22) / 0.33;
          y = ground; sy = 1 - 0.18 * Math.exp(-u * 7) * Math.cos(u * 18);
          x += Math.sin(t * 260) * 6 * (1 - u); armA = lerp(-150, 0, clamp01(u * 3));
          showBurst(this.burst, landX, ground - 10, 0.4 + 0.9 * clamp01(u * 2.2), 1 - clamp01((u - 0.55) / 0.45));
        } else {                                                // big leap to the top-right
          const u = (t - 0.55) / 0.45;
          x = lerp(landX, W + 260, u); y = ground - (ground + feet + 120) * u - Math.sin(Math.PI * u) * 80;
          rotA = 18 * u; legA = 35; armA = -120;
          this.burst.setAttribute("opacity", 0);
        }
        g.setAttribute("transform",
          `translate(${x - cx} ${y - feet}) translate(${cx} ${feet}) rotate(${rotA}) scale(1 ${sy}) translate(${-cx} ${-feet})`);
        rot(this.parts.legF, legA, 72, 100); rot(this.parts.legB, -legA, 70, 100); rot(this.parts.arm, armA, 88, 52);
      } },
    // Week 3: speedster zig-zags across the page (bottom-right to top-left), leaving a lightning trail
    3: { dur: 2600, top: 0, size: 160, build(g, wrap, outer) {
        this.anim = runner(g, { color: "#1e5fd6", skin: "#1e5fd6", headCol: "#9fd8ff", streaks: "#9fd8ff", dark: "#123c8c" });
        this.trailInk = el("polyline", { fill: "none", stroke: INK, "stroke-width": 11, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: .85 });
        this.trail = el("polyline", { fill: "none", stroke: "#ffd23f", "stroke-width": 6, "stroke-linejoin": "round", "stroke-linecap": "round" });
        wrap.insertBefore(this.trailInk, outer); wrap.insertBefore(this.trail, outer);
        this.hist = [];
      },
      frame(g, t, W, Hh) {
        const P = [[W + 160, Hh * 0.82], [W * 0.64, Hh * 0.2], [W * 0.38, Hh * 0.74], [-180, Hh * 0.16]];
        const segs = P.length - 1, k = Math.min(segs - 1, Math.floor(t * segs)), u = ease(t * segs - k);
        const x = lerp(P[k][0], P[k + 1][0], u), y = lerp(P[k][1], P[k + 1][1], u);
        const dx = P[k + 1][0] - P[k][0], dy = P[k + 1][1] - P[k][1];
        const flip = dx < 0 ? -1 : 1, lean = Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI * 0.5;
        const S = SCALE, cx = 90 * S, cy = 80 * S;
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${lean * flip}) scale(${flip} 1) translate(${-cx} ${-cy})`);
        this.hist.push([x, y]); if (this.hist.length > 16) this.hist.shift();
        const pts = this.hist.map(p => p.map(v => v.toFixed(0)).join(",")).join(" ");
        this.trail.setAttribute("points", pts); this.trailInk.setAttribute("points", pts);
        this.anim(t * Math.PI * 26);
      } },
    // Week 4: three heroes arrive from three edges, TEAM UP! in the middle, then fly off together
    4: { dur: 4400, top: 0, size: 150, build(g, wrap, outer) {
        this.members = [["#7b3fe4", "#ffd23f"], ["#e63946", "#1e5fd6"], ["#2f9e44", "#141414"]].map(([col, cape]) => {
          const m = el("g", {}, outer), sub = el("g", { transform: `scale(${SCALE * 0.8})` }, m);
          return { el: m, anim: runner(sub, { color: col, cape, dark: INK }) };
        });
        this.burst = burst(wrap, outer, "TEAM UP!", "#ff6b6b");
      },
      frame(g, t, W, Hh) {
        const S = SCALE * 0.8, cx = 90 * S, cy = 80 * S;
        const M = [W * 0.5, Hh * 0.46];
        const start = [[W * 0.5, -220], [-220, Hh * 0.5], [W + 220, Hh + 160]];
        const meet = [[M[0], M[1] - 20], [M[0] - 140 * S / 1.2, M[1] + 30], [M[0] + 140 * S / 1.2, M[1] + 30]];
        this.members.forEach((m, i) => {
          let x, y, flip = 1, tilt = 0;
          if (t < 0.42) {
            const u = ease(t / 0.42);
            x = lerp(start[i][0], meet[i][0], u); y = lerp(start[i][1], meet[i][1], u);
            flip = start[i][0] > meet[i][0] ? -1 : 1;
          } else if (t < 0.64) {
            const u = (t - 0.42) / 0.22;
            x = meet[i][0]; y = meet[i][1] - Math.abs(Math.sin(u * Math.PI * 2 + i)) * 14;
            flip = i === 2 ? -1 : 1;
          } else {
            const u = (t - 0.64) / 0.36;
            x = meet[i][0] + u * 140; y = lerp(meet[i][1], -320, u * u); tilt = -30 * u;
          }
          m.el.setAttribute("transform", `translate(${x} ${y}) rotate(${tilt}) scale(${flip} 1) translate(${-cx} ${-cy})`);
          m.anim(t * Math.PI * 16 + i * 1.3);
        });
        if (t >= 0.42 && t < 0.7) {
          const u = (t - 0.42) / 0.28;
          showBurst(this.burst, M[0], M[1] - 150 * S, 0.3 + 0.8 * clamp01(u * 2.5), 1 - clamp01((u - 0.6) / 0.4));
        } else this.burst.setAttribute("opacity", 0);
      } },
    // Week 5: caped flyer towing a banner of words
    5: { dur: 4600, top: 0.24, size: 170, build(g) {
        const tow = el("g", {}, g);
        el("path", { d: "M18 70 L-40 64", stroke: INK, "stroke-width": 2 }, tow);
        el("rect", { x: -260, y: 46, width: 220, height: 38, fill: "#fff", stroke: INK, "stroke-width": 3 }, tow);
        const tx = el("text", { x: -150, y: 73, "text-anchor": "middle", "font-family": "Bangers, Impact, sans-serif", "font-size": 26, fill: INK }, tow);
        tx.textContent = "MORE WORDS!";
        this.anim = flyer(g, { color: "#f08c00", cape: "#e63946", dark: "#9c4a00" });
      },
      frame(g, t, W) {
        g.setAttribute("transform", `translate(${-200 + (W + 520) * t} ${Math.sin(t * 9) * 12})`);
        this.anim(t * 30);
      } },
    // Week 6: clawed brawler sprinting
    6: { dur: 3000, top: 0.33, size: 165, build(g) {
        this.anim = runner(g, { color: "#ffd23f", skin: "#ffd23f", dark: "#1e5fd6", headCol: "#ffd23f", hair: true, mask: INK, claws: true });
      },
      frame(g, t, W) {
        g.setAttribute("transform", `translate(${-200 + (W + 400) * t} ${-Math.abs(Math.sin(t * Math.PI * 9)) * 8})`);
        this.anim(t * Math.PI * 18);
      } },
    // Week 7: armoured flyer rockets up from the bottom-left, loops the loop, exits top-right
    7: { dur: 3600, top: 0, size: 170, build(g, wrap, outer) {
        this.anim = flyer(g, { color: "#c92a2a", dark: "#c92a2a", headCol: "#c92a2a", face: "#ffd23f", flames: true });
        this.smoke = el("g", {}); wrap.insertBefore(this.smoke, outer); this.puffs = []; this.last = null;
      },
      pos(t, W, Hh) {
        const R = Math.min(Hh * 0.24, 170), C = [W * 0.48, Hh * 0.46], B = [C[0], C[1] + R];
        if (t < 0.33) { const u = t / 0.33; return [lerp(-260, B[0], u), lerp(B[1] + 200, B[1], Math.sin(u * Math.PI / 2))]; }
        if (t < 0.68) { const f = 2 * Math.PI * (t - 0.33) / 0.35; return [C[0] + R * Math.sin(f), C[1] + R * Math.cos(f)]; }
        const u = (t - 0.68) / 0.32; return [lerp(B[0], W + 300, u), lerp(B[1], -300, u * u * 0.6 + u * 0.4)];
      },
      frame(g, t, W, Hh) {
        const [x, y] = this.pos(t, W, Hh);
        const t2 = t < 0.995 ? t + 0.004 : t - 0.004, [x2, y2] = this.pos(t2, W, Hh);
        let a = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI; if (t2 < t) a += 180;
        const S = SCALE, cx = 90 * S, cy = 60 * S;
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${a}) translate(${-cx} ${-cy})`);
        // little smoke puffs left behind
        if (!this.last || Math.hypot(x - this.last[0], y - this.last[1]) > 38) {
          this.last = [x, y];
          this.puffs.push({ c: el("circle", { cx: x, cy: y, r: 9, fill: "#fff", stroke: INK, "stroke-width": 2.5 }, this.smoke), born: t });
        }
        this.puffs.forEach(p => { const age = (t - p.born) / 0.25; p.c.setAttribute("opacity", Math.max(0, 1 - age)); p.c.setAttribute("r", 9 + age * 12); });
        this.anim(t * 40);
      } },
  };

  const hero = H[week];
  if (!hero) return;

  function play() {
    const old = document.querySelector(".hero-layer"); if (old) old.remove();
    const layer = document.createElement("div"); layer.className = "hero-layer"; layer.setAttribute("aria-hidden", "true");
    const W = window.innerWidth, Hh = window.innerHeight;
    const svg = el("svg", { width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}` });
    svg.style.left = "0"; svg.style.top = "0";
    const wrap = el("g", { transform: `translate(0 ${Hh * hero.top})` }, svg);
    const g = el("g", {}, wrap);
    const inner = el("g", { transform: `scale(${SCALE})` }, g);   // draw 1.5x bigger
    layer.appendChild(svg); document.body.appendChild(layer);
    hero.build(inner, wrap, g);
    // test hook: page.html#hero=0.4 freezes the animation at 40% (used to check the drawings)
    const frozen = /hero=([\d.]+)/.exec(location.hash);
    if (frozen) { hero.frame(g, +frozen[1], W, Hh); return; }
    const t0 = performance.now();
    (function tick(now) {
      const t = Math.max(0, Math.min(1, (now - t0) / hero.dur));   // rAF time can be a hair before t0
      hero.frame(g, t, W, Hh);
      if (t < 1) requestAnimationFrame(tick); else layer.remove();
    })(t0);
  }
  const SCALE = window.innerWidth < 700 ? 1 : 1.5;

  const btn = document.createElement("button");
  btn.className = "replay"; btn.type = "button"; btn.textContent = "▶ Again!";
  btn.title = "Play the hero animation again";
  btn.onclick = play;
  document.body.appendChild(btn);
  // play once the fonts/page are ready
  if (document.readyState === "complete") setTimeout(play, 300);
  else window.addEventListener("load", () => setTimeout(play, 300));
})();
