const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const header = document.getElementById("header");
const menu = document.getElementById("menu");
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");
const islandHome = document.querySelector(".island-home");

/* скролл: сначала читаем позицию, потом пишем класс — иначе браузер
   пересчитывает layout между чтением и записью (forced reflow) */
let scrollRaf = 0;
let headerScrolled = null;
const applyScroll = () => {
  scrollRaf = 0;
  const on = window.scrollY > 24;
  if (on !== headerScrolled) {
    headerScrolled = on;
    header.classList.toggle("scrolled", on);
  }
};
const onScroll = () => {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(applyScroll);
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

let lastFocused = null;

const openMenu = () => {
  lastFocused = document.activeElement;
  menu.classList.add("open");
  menu.setAttribute("aria-hidden", "false");
  menuToggle.classList.add("active");
  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Закрыть меню");
  document.body.classList.add("menu-open");
  window.setTimeout(() => menuClose.focus(), 220);
};

const closeMenu = () => {
  if (!menu.classList.contains("open") || menu.classList.contains("closing")) return;
  menu.classList.add("closing");
  menuToggle.classList.remove("active");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Открыть меню");
  document.body.classList.remove("menu-open");
  const finish = () => {
    menu.classList.remove("open", "closing");
    menu.setAttribute("aria-hidden", "true");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  };
  if (reduceMotion) finish();
  else window.setTimeout(finish, 250);
};

menuToggle.addEventListener("click", () => {
  menu.classList.contains("open") ? closeMenu() : openMenu();
});
menuClose.addEventListener("click", closeMenu);
menu.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeMenu));
menu.querySelectorAll(".menu-link").forEach((link) => link.addEventListener("click", closeMenu));
islandHome.addEventListener("click", closeMenu);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("visible"));
}

document.getElementById("year").textContent = new Date().getFullYear();

const clock = document.getElementById("quickClock");
const updateClock = () => {
  if (!clock) return;
  clock.textContent = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
};
updateClock();
window.setInterval(updateClock, 30000);

/* copy telegram handle */
const copyHandle = document.getElementById("copyHandle");
if (copyHandle) {
  copyHandle.addEventListener("click", async () => {
    const handle = copyHandle.dataset.handle || "@GalinovDev";
    try {
      await navigator.clipboard.writeText(handle);
      copyHandle.textContent = "ник скопирован ✓";
      window.setTimeout(() => { copyHandle.textContent = "скопировать " + handle; }, 1900);
    } catch {
      window.open("https://t.me/GalinovDev", "_blank", "noopener");
    }
  });
}

/* ---------- ASCII objects ---------- */
(() => {
  const RAMP = " .:-=+*#%@";

  const buildCube = () => {
    const faces = [
      [-1, 0, 0], [1, 0, 0],
      [0, -1, 0], [0, 1, 0],
      [0, 0, -1], [0, 0, 1],
    ];
    const pts = [];
    const n = 20;
    faces.forEach(([nx, ny, nz]) => {
      for (let a = 0; a <= n; a += 1) {
        for (let b = 0; b <= n; b += 1) {
          const u = (a / n) * 2 - 1;
          const v = (b / n) * 2 - 1;
          let x;
          let y;
          let z;
          if (nx !== 0) {
            x = nx;
            y = u;
            z = v;
          } else if (ny !== 0) {
            y = ny;
            x = u;
            z = v;
          } else {
            z = nz;
            x = u;
            y = v;
          }
          const edge = a === 0 || a === n || b === 0 || b === n;
          pts.push({ x, y, z, nx, ny, nz, base: edge ? 1 : 0.78, edge });
        }
      }
    });
    return pts;
  };

  const buildTorus = () => {
    const pts = [];
    const uN = 72;
    const vN = 24;
    const R = 1;
    const r = 0.3;
    for (let i = 0; i < uN; i += 1) {
      const u = (i / uN) * Math.PI * 2;
      for (let j = 0; j < vN; j += 1) {
        const v = (j / vN) * Math.PI * 2;
        const ring = R + r * Math.cos(v);
        const onLine = i % 3 === 0 || j % 3 === 0;
        pts.push({
          x: ring * Math.cos(u),
          y: ring * Math.sin(u),
          z: r * Math.sin(v),
          base: onLine ? 1 : 0.48,
        });
      }
    }
    return pts;
  };

  const buildSphere = () => {
    const pts = [];
    const latN = 20;
    const lonN = 44;
    for (let i = 0; i <= latN; i += 1) {
      const lat = (i / latN - 0.5) * Math.PI;
      for (let j = 0; j < lonN; j += 1) {
        const lon = (j / lonN) * Math.PI * 2;
        const x = Math.cos(lat) * Math.cos(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.sin(lon);
        const onLine = i % 3 === 0 || j % 4 === 0;
        pts.push({ x, y, z, base: onLine ? 1 : 0.14 });
      }
    }
    return pts;
  };

  const init = (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mode = canvas.dataset.ascii || "cube";
    const lineBase = parseFloat(canvas.dataset.line) || 10;
    const points = mode === "sphere" ? buildSphere() : mode === "torus" ? buildTorus() : buildCube();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const state = {
      w: 1, h: 1, cols: 1, rows: 1, cw: 1, ch: 1, fs: 9,
      angle: mode === "cube" ? -0.7 : -0.5,
    };
    let buf = new Float32Array(1);
    let zbuf = new Float32Array(1);
    let raf = null;
    let last = 0;

    const draw = () => {
      const { w, h, cols, rows, cw, ch, fs, angle } = state;
      buf.fill(0);
      if (mode === "torus" || mode === "cube") zbuf.fill(-9);

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const cosT = Math.cos(-0.36);
      const sinT = Math.sin(-0.36);
      const scale = Math.min(w, h) * (mode === "cube" ? 0.3 : mode === "torus" ? 0.26 : 0.38);
      const cx = w / 2;
      const cy = h / 2;

      for (let i = 0; i < points.length; i += 1) {
        const p = points[i];
        const x1 = p.x * cosA + p.z * sinA;
        const z1 = -p.x * sinA + p.z * cosA;
        const y2 = p.y * cosT - z1 * sinT;
        const z2 = p.y * sinT + z1 * cosT;

        let brightness;
        if (mode === "sphere") {
          if (z2 <= 0) continue;
          brightness = p.base * (0.34 + 0.66 * Math.pow(z2, 0.85));
        } else if (mode === "cube" && p.nx !== undefined) {
          const nx1 = p.nx * cosA + p.nz * sinA;
          const nz1 = -p.nx * sinA + p.nz * cosA;
          const nz2 = p.ny * sinT + nz1 * cosT;
          brightness = p.base * (0.28 + 0.72 * Math.max(0, nz2));
        } else {
          brightness = p.base * (0.3 + 0.7 * ((z2 + 1.7) / 3.4));
        }
        brightness = Math.min(1, brightness);

        const persp = 3.2 / (3.2 - z2);
        const sx = cx + x1 * persp * scale;
        const sy = cy + y2 * persp * scale;
        const c = Math.floor(sx / cw);
        const r = Math.floor(sy / ch);
        if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const idx = r * cols + c;
        if (mode === "torus" || mode === "cube") {
          if (z2 <= zbuf[idx]) continue;
          zbuf[idx] = z2;
          buf[idx] = brightness;
        } else if (brightness > buf[idx]) {
          buf[idx] = brightness;
        }
      }

      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "rgba(255,255,255,0.11)";
      const dot = Math.max(0.6, cw * 0.08);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          ctx.fillRect(c * cw + cw / 2 - dot / 2, r * ch + ch / 2 - dot / 2, dot, dot);
        }
      }

      ctx.font = `${fs}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const maxAlpha = mode === "sphere" ? 0.78 : 0.9;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const b = buf[r * cols + c];
          if (b < 0.08) continue;
          const glyph = RAMP[Math.min(RAMP.length - 1, Math.round(b * (RAMP.length - 1)))];
          if (glyph === " ") continue;
          ctx.fillStyle = `rgba(255,255,255,${(0.1 + b * maxAlpha).toFixed(3)})`;
          ctx.fillText(glyph, c * cw + cw / 2, r * ch + ch / 2);
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      state.w = w;
      state.h = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.rows = Math.max(4, Math.round(h / lineBase));
      state.ch = h / state.rows;
      state.cols = Math.max(8, Math.round(w / (state.ch * 0.62)));
      state.cw = w / state.cols;
      state.fs = Math.max(5.5, Math.min(state.ch * 1.06, state.cw / 0.6, 18));
      buf = new Float32Array(state.cols * state.rows);
      zbuf = new Float32Array(state.cols * state.rows);
      draw();
    };

    const tick = (t) => {
      if (!last) last = t;
      const dt = t - last;
      if (dt >= 33) {
        state.angle += (mode === "sphere" ? 0.3 : mode === "torus" ? 0.36 : 0.42) * (Math.min(dt, 120) / 1000);
        draw();
        last = t;
      }
      raf = requestAnimationFrame(tick);
    };

    resize();

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    if (!reduceMotion && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !raf) {
              last = 0;
              raf = requestAnimationFrame(tick);
            } else if (!entry.isIntersecting && raf) {
              cancelAnimationFrame(raf);
              raf = null;
            }
          });
        },
        { threshold: 0 }
      );
      io.observe(canvas);
    }
  };

  document.querySelectorAll("canvas[data-ascii]").forEach(init);
})();

(() => {
  const canvas = document.getElementById("dataField");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789{}[]<>/\\|=+-*#%&@$";
  const CELL_W = 8;
  const CELL_H = 9;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash01 = (x, y, seed) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return v - Math.floor(v);
  };

  let w = 1;
  let h = 1;
  let cols = 0;
  let rows = 0;
  let dpr = 1;
  let raf = null;
  let last = 0;
  let time = 0;
  let colBoost = [];
  let colSpeed = [];

  const setupCols = () => {
    colBoost = new Float32Array(cols);
    colSpeed = new Float32Array(cols);
    for (let c = 0; c < cols; c += 1) {
      const band = 0.5 + 0.5 * Math.sin(c * 0.11 + 1.8 * Math.sin(c * 0.019 + 2.1));
      colBoost[c] = 0.18 + 0.87 * Math.pow(band, 1.5);
      colSpeed[c] = 0.3 + 2.6 * Math.pow(hash01(c, 0, 3.7), 2);
    }
  };

  const field = (x, y, t) => {
    const nx = x * 0.0042;
    const ny = y * 0.0036;
    let n = Math.sin(nx * 1.6 + t * 0.11) * Math.cos(ny * 1.25 - t * 0.09);
    n += 0.75 * Math.sin((nx + ny) * 1.9 + t * 0.07 + 1.3);
    n += 0.5 * Math.cos((nx - ny * 1.3) * 2.4 - t * 0.05);
    n += 0.28 * Math.sin(nx * 5.1 - ny * 3.7 + t * 0.16);
    return n / 2.53;
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(6, 6, 8, 0.66)";
    ctx.fillRect(0, 0, w, h);
    const drift = t * 4;
    let alphaKey = -1;

    for (let r = 0; r < rows; r += 1) {
      const y = (r + 0.5) * CELL_H;
      for (let c = 0; c < cols; c += 1) {
        const x = (c + 0.5) * CELL_W;
        let n = field(x + t * 1.5, y + drift, t);
        n += 0.16 * Math.sin(c * 0.23 + t * 0.4);

        const mask = smoothstep(0.13, 0.37, n);
        if (mask < 0.025) continue;
        if (hash01(c, 0, 27.3) < 0.09) continue;
        if (hash01(c, r, 19.3) < 0.04) continue;

        const flick = 0.84 + 0.16 * Math.sin(t * 1.3 + c * 0.6 + r * 0.23);
        let alpha = (0.01 + 0.9 * Math.pow(mask, 1.35)) * colBoost[c] * flick;
        alpha *= 0.35 + 0.65 * Math.pow(hash01(c, r, 41.7), 1.4);
        if (alpha < 0.018) continue;

        const shift = Math.floor(t * colSpeed[c]);
        const idx = Math.floor(hash01(c * 1.7, (r + shift) * 2.3, 7.1) * GLYPHS.length);
        const key = Math.round(alpha * 60);
        if (key !== alphaKey) {
          alphaKey = key;
          ctx.fillStyle = `rgba(255,255,255,${(key / 60).toFixed(3)})`;
        }
        ctx.fillText(GLYPHS[idx], x, y);
      }
    }
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / CELL_W);
    rows = Math.ceil(h / CELL_H);
    ctx.font = `${CELL_W * 1.02}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    setupCols();
    draw(time);
  };

  const tick = (now) => {
    if (!last) last = now;
    if (now - last >= 66) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      time += dt;
      draw(time);
    }
    raf = requestAnimationFrame(tick);
  };

  resize();

  // ресайз через rAF: один пересчёт на кадр, без лавины layout-чтений
  let resizeRaf = 0;
  const queueResize = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      resize();
    });
  };

  if (reduceMotion) {
    window.addEventListener("resize", queueResize, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(0));
    return;
  }

  window.addEventListener("resize", queueResize, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    } else if (!raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(time));

  raf = requestAnimationFrame(tick);
})();

/* manifesto auto-fit */
(() => {
  const lines = document.querySelectorAll(".st-line");
  if (!lines.length) return;
  const fit = () => {
    // сначала сбрасываем размеры и снимаем геометрию одним проходом,
    // потом пишем стили — так браузер не пересчитывает layout на каждой строке
    const jobs = [];
    lines.forEach((line) => {
      const cmd = line.querySelector(".st-cmd");
      if (!cmd) return;
      line.style.fontSize = "";
      const caret = line.querySelector(".st-caret");
      const caretW = caret ? caret.offsetWidth + 8 : 0;
      const avail = line.clientWidth - caretW;
      const box = cmd.getBoundingClientRect();
      if (box.width > avail && box.width > 0) {
        const cur = parseFloat(getComputedStyle(line).fontSize);
        if (cur > 0) {
          jobs.push([line, Math.max(11, Math.floor(cur * (avail / box.width) * 0.97))]);
        }
      }
    });
    jobs.forEach(([line, size]) => { line.style.fontSize = size + "px"; });
  };
  let raf = 0;
  window.addEventListener("resize", () => {
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { raf = 0; fit(); });
  }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener("load", fit);
  fit();
})();

/* mono-label scramble-in */
(() => {
  const labels = document.querySelectorAll(".mono-label");
  if (!labels.length) return;
  const CHARS = "!<>-_\\/[]{}=+*^?#01";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const build = (el) => {
    const text = el.dataset.text || el.textContent.trim();
    el.dataset.text = text;
    el.textContent = "";
    const spans = [];
    for (const ch of text) {
      const sp = document.createElement("span");
      sp.className = "lbl-char";
      sp.textContent = ch === " " ? "\u00A0" : ch;
      el.appendChild(sp);
      spans.push(sp);
    }
    return spans;
  };

  const animate = (el) => {
    const spans = build(el);
    if (reduce) return;
    const text = el.dataset.text;
    spans.forEach((sp, i) => {
      const delay = 180 + i * 28;
      const settle = 260 + i * 28;
      let ticks = 0;
      const maxTicks = 5;
      const scramble = () => {
        ticks += 1;
        if (ticks <= maxTicks && text[i] !== " ") {
          sp.textContent = CHARS[Math.floor(Math.random() * CHARS.length)];
          sp.classList.add("scramble");
          window.setTimeout(scramble, 40);
        } else {
          sp.textContent = text[i] === " " ? "\u00A0" : text[i];
          sp.classList.remove("scramble");
        }
      };
      window.setTimeout(() => { sp.textContent = CHARS[Math.floor(Math.random() * CHARS.length)]; sp.classList.add("scramble"); window.setTimeout(scramble, 40); }, delay);
      void settle;
    });
  };

  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          animate(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.4 });
    labels.forEach((l) => io.observe(l));
  } else {
    labels.forEach((l) => build(l));
  }
})();

/* scroll progress: высоту документа читаем только при resize/load, не на каждый скролл */
(() => {
  const bar = document.querySelector(".scroll-progress");
  if (!bar) return;
  let max = 0;
  let raf = 0;
  const measure = () => {
    max = document.documentElement.scrollHeight - window.innerHeight;
  };
  const paint = () => {
    raf = 0;
    bar.style.width = (max > 0 ? Math.min(window.scrollY / max, 1) * 100 : 0) + "%";
  };
  window.addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(paint);
  }, { passive: true });
  window.addEventListener("resize", () => { measure(); paint(); }, { passive: true });
  window.addEventListener("load", () => { measure(); paint(); });
  measure();
  paint();
})();

/* interactive terminal */
(() => {
  const form = document.getElementById("termForm");
  const input = document.getElementById("termInput");
  const body = document.getElementById("termBody");
  if (!form || !input || !body) return;

  const lines = [];
  let typing = false;
  const queue = [];

  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  };

  const render = () => {
    body.innerHTML = lines
      .map((l) => `<div class="term-line">${l}</div>`)
      .join('<div class="term-line">&nbsp;</div>');
    // пишем в свой скролл-контейнер в конце кадра: не ломаем текущий layout
    requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
  };

  const push = (html) => {
    lines.push(html);
    if (!typing) render();
  };

  const typeOut = (html, plain) => {
    const safePlain = plain || html;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      push(html);
      return;
    }
    queue.push({ html, safePlain });
    if (typing) return;
    typing = true;
    const next = () => {
      const item = queue.shift();
      if (!item) {
        typing = false;
        render();
        return;
      }
      const idx = lines.push("") - 1;
      const plain = item.safePlain;
      let i = 0;
      const step = () => {
        i += 1;
        // печатаем по видимому тексту и только в конце подставляем разметку,
        // иначе обрезка HTML по длине строки рвёт слово и теги
        lines[idx] = i < plain.length ? esc(plain.slice(0, i)) : item.html;
        render();
        if (i < plain.length) {
          window.setTimeout(step, 14);
        } else {
          window.setTimeout(next, 120);
        }
      };
      step();
    };
    next();
  };

  const cmd = (text) => push(`<span class="dim">❯</span> <span class="cmd">${esc(text)}</span>`);

  const OUT = {
    help: () => {
      push('<span class="out">команды:</span>');
      push('<span class="out">about, skills, stack, projects, contact, price, process, time, clear</span>');
      push('<span class="dim">или спроси что угодно, я отвечу ссылками и фактами</span>');
    },
    about: () => typeOut('<span class="ok">Даниил, 17 лет. Веб-разработка с 14, 3+ года практики.</span>', "Даниил, 17 лет. Веб-разработка с 14, 3+ года практики."),
    skills: () => push('<span class="out">html, css, javascript, react, node.js, python, figma, wordpress, git</span>'),
    stack: () => push('<span class="out">html, css, javascript, react, node.js, python, figma, wordpress, git</span>'),
    projects: () => {
      push('<span class="out">Dagalin.org — справочник по судам РФ: карточки судов, поиск по подсудности, калькулятор сроков, образцы и статьи (Drupal 11)</span>');
      push('<a class="out" href="https://dagalin.org" target="_blank" rel="noopener">dagalin.org</a>');
      push('<span class="dim">как я его веду — рассказываю в telegram</span>');
      push('<a class="out" href="https://t.me/GalinovDev" target="_blank" rel="noopener">t.me/GalinovDev</a>');
    },
    contact: () => {
      push('<span class="ok">telegram:</span> <a href="https://t.me/GalinovDev" target="_blank" rel="noopener">t.me/GalinovDev</a>');
      push('<span class="dim">пишите в личку, отвечу в течение дня</span>');
    },
    price: () => {
      push('<span class="out">цена зависит от задачи. Точную смету дам после 20 минут разговора.</span>');
      push('<span class="out">лендинг от 30 000 ₽, корпоративный от 60 000 ₽, магазин от 90 000 ₽.</span>');
      push('<span class="dim">срок: лендинг от 7 дней, магазин от 3 недель</span>');
    },
    process: () => {
      push('<span class="out">01 знакомство → 02 прототип и дизайн → 03 разработка → 04 запуск</span>');
      push('<span class="dim">связь напрямую, без менеджеров</span>');
    },
    time: () => push(`<span class="ok">сейчас ${new Date().toLocaleTimeString("ru-RU")}</span>`),
    clear: () => { lines.length = 0; render(); },
  };

  const FALLBACK = [
    { re: /привет|hello|hi/i, out: () => typeOut('<span class="ok">Привет. Чем занят — сайт, приложение или вопрос?</span>', "Привет. Чем занят — сайт, приложение или вопрос?") },
    { re: /скольк|цен|стоим|price/i, out: OUT.price },
    { re: /контакт|связ|тг|telegram|почт|mail/i, out: OUT.contact },
    { re: /срок|быстр|времени/i, out: () => push('<span class="out">лендинг от 7 дней. Точный срок после обсуждения задачи.</span>') },
    { re: /возраст|лет|сколько тебе/i, out: () => typeOut('<span class="ok">17. Код с 14. Опыт важнее цифры.</span>', "17. Код с 14. Опыт важнее цифры.") },
    { re: /работ|проект|кейс|portfolio/i, out: OUT.projects },
    { re: /стек|технолог|инструмент/i, out: OUT.stack },
    { re: /кто ты|о себе|about/i, out: OUT.about },
    { re: /спасиб|thanks/i, out: () => push('<span class="ok">обращайся.</span>') },
  ];

  const run = (raw) => {
    const text = raw.trim();
    if (!text) return;
    cmd(text);
    const key = text.toLowerCase().replace(/\/$/, "").trim();
    if (OUT[key]) {
      OUT[key]();
      return;
    }
    const hit = FALLBACK.find((f) => f.re.test(text));
    if (hit) {
      hit.out();
      return;
    }
    push('<span class="dim">не понял команду. Список: <span class="ok">help</span>. Или напиши словами — понял смысл.</span>');
  };

  const flushTyping = () => {
    if (!typing) return;
    queue.length = 0;
    typing = false;
    render();
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    flushTyping();
    const val = input.value;
    input.value = "";
    run(val);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !input.value.trim()) {
      e.preventDefault();
      push('<span class="dim">пустая строка. Попробуй <span class="ok">help</span>.</span>');
    }
  });

  /* welcome sequence */
  typeOut('<span class="dim">// портфолио Даниила Галинова. Консоль живая, попробуйте.</span>', "// портфолио Даниила Галинова. Консоль живая, попробуйте.");
  typeOut('<span class="ok">введите команду. Список — <span class="cmd">help</span></span>', "введите команду. Список — help");
})();
