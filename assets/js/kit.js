/* Small shared toolkit for The Web of Heroes widgets (plain JS + D3 v7). */
window.KIT = (function () {
  const PAL = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
  const INK = "#141414", GREY = "#c9c9c9";

  // HiDPI canvas that fills its stage width; calls draw() on resize
  function canvas(stage, height, draw) {
    const c = document.createElement("canvas");
    stage.appendChild(c);
    const ctx = c.getContext("2d");
    const state = { c, ctx, w: 0, h: height };
    function resize() {
      const dpr = window.devicePixelRatio || 1;
      state.w = stage.clientWidth;
      c.width = state.w * dpr; c.height = height * dpr;
      c.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw && draw();
    }
    window.addEventListener("resize", resize);
    state.resize = resize;
    requestAnimationFrame(resize);
    return state;
  }

  // Pill group: <div class="pills"><button data-v="a" class="on">..</button>...</div>
  function pills(root, cb) {
    root.querySelectorAll("button").forEach(b => {
      b.type = "button";
      b.onclick = () => {
        root.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
        cb(b.dataset.v);
      };
    });
    const on = root.querySelector("button.on");
    return on ? on.dataset.v : null;
  }

  function tip(stage) {
    const t = document.createElement("div");
    t.className = "tip"; stage.appendChild(t);
    return {
      show(html, x, y) {
        t.innerHTML = html; t.style.opacity = 1;
        const w = t.offsetWidth, sw = stage.clientWidth;
        t.style.left = Math.min(sw - w - 4, Math.max(4, x + 14)) + "px";
        t.style.top = Math.max(4, y - t.offsetHeight - 10) + "px";
      },
      hide() { t.style.opacity = 0; }
    };
  }

  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  // Fill a <datalist> with character names; returns lookup(name) -> index or -1
  function names(G, datalist, filter) {
    const map = new Map();
    const order = G.full.map((n, i) => i).filter(i => !filter || filter(i))
      .sort((a, b) => G.full[a].localeCompare(G.full[b]));
    for (const i of order) {
      const o = document.createElement("option"); o.value = G.full[i]; datalist.appendChild(o);
      map.set(G.full[i].toLowerCase(), i);
      if (!map.has(G.name[i].toLowerCase())) map.set(G.name[i].toLowerCase(), i);
    }
    return s => { const k = String(s || "").trim().toLowerCase(); return map.has(k) ? map.get(k) : -1; };
  }

  // Map layout coords (0..1) into a padded canvas
  function scaler(w, h, pad) {
    const p = pad || 18;
    return (xy) => [p + xy[0] * (w - 2 * p), p + (1 - xy[1]) * (h - 2 * p)];
  }

  // nearest point (within r px) among projected positions
  function nearest(pts, x, y, r) {
    let best = -1, bd = r * r;
    for (let i = 0; i < pts.length; i++) {
      if (!pts[i]) continue;
      const dx = pts[i][0] - x, dy = pts[i][1] - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function label(ctx, text, x, y, opts) {
    const o = opts || {};
    ctx.font = (o.bold ? "700 " : "600 ") + (o.size || 12) + "px system-ui, sans-serif";
    const w = ctx.measureText(text).width;
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    const bx = x - w / 2 - 5, by = y - (o.size || 12) - 4, bw = w + 10, bh = (o.size || 12) + 8;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 5) : ctx.rect(bx, by, bw, bh);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(text, x, y - 1);
  }

  return { PAL, INK, GREY, canvas, pills, tip, esc, names, scaler, nearest, label };
})();
