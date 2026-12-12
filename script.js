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

/* ---------- ASCII-анимация: вращающийся тор ---------- */
(() => {
  const stage = document.getElementById("asciiStage");
  const cycleEl = document.getElementById("asciiCycle");
  if (!stage) return;

  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Канонический рендер тора (как в donut.c): R1 — труба, R2 — кольцо.
  // Угол по кольцу — j, по трубе — i.
  const RAMP = ".,-~:;=!*#$@";    // 11 уровней яркости
  const R1 = 1;
  const R2 = 2;
  const K2 = 5;                   // «расстояние до камеры»

  const J_STEP = 0.085;           // шаг по кольцу
  const I_STEP = 0.03;            // шаг по трубе

  let A = 0.6;                    // наклон: при таком значении видно отверстие
  let B = 0.4;                    // поворот
  let raf = 0;
  let last = 0;
  let cols = 40;
  let rows = 22;
  let visible = true;

  const grid = () => {
    const cs = getComputedStyle(stage);
    const fs = parseFloat(cs.fontSize) || 10;
    const lh = parseFloat(cs.lineHeight) || fs;
    // JetBrains Mono: глиф ровно 0.6em
    cols = Math.max(24, Math.floor(stage.clientWidth / (fs * 0.6)));
    rows = Math.max(12, Math.floor(stage.clientHeight / lh));
  };

  const render = () => {
    const cs = getComputedStyle(stage);
    const fsPx = parseFloat(cs.fontSize) || 10;
    const lhPx = parseFloat(cs.lineHeight) || fsPx;
    // глиф уже строки → при переводе в символы X «растягиваем»
    const aspect = (fsPx * 0.6) / lhPx;

    const cosA = Math.cos(A);
    const sinA = Math.sin(A);
    const cosB = Math.cos(B);
    const sinB = Math.sin(B);

    const pts = [];

    for (let j = 0; j < 6.28318; j += J_STEP) {
      const ct = Math.cos(j);
      const st = Math.sin(j);
      const ring = R2 + R1 * ct;

      for (let i = 0; i < 6.28318; i += I_STEP) {
        const sp = Math.sin(i);
        const cp = Math.cos(i);

        const depth = 1 / (sp * ring * sinA + st * cosA + K2);
        const t = sp * ring * cosA - st * sinA;

        const x = depth * (cp * ring * cosB - t * sinB);
        const y = depth * (cp * ring * sinB + t * cosB);

        // нормаль в диапазоне -1..1 → растягиваем на всю шкалу символов
        const n = (st * sinA - sp * ct * cosA) * cosB - sp * ct * sinA - st * cosA - cp * ct * sinB;
        // гамма: основная масса символов тусклая, яркие — только блики
        let f = Math.max(0, Math.min(1, n * 0.5 + 0.5));
        f = Math.pow(f, 2.4);
        const lum = Math.round(f * (RAMP.length - 1));

        pts.push([x, y, depth, lum]);
      }
    }

    if (!pts.length) {
      stage.textContent = "";
      return;
    }

    // границы в координатах «символы/строки»
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pts.length; i += 1) {
      const px = pts[i][0];
      const py = pts[i][1];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    const spanX = Math.max(maxX - minX, 1e-6);
    const spanY = Math.max(maxY - minY, 1e-6);
    const scale = Math.min((cols * 0.92) / spanX, (rows * 0.92) / (spanY * aspect));

    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const out = new Array(cols * rows).fill(" ");
    const zBuf = new Float32Array(cols * rows).fill(0);

    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      const sx = Math.round(cols / 2 + (p[0] - midX) * scale);
      // по Y домножаем на aspect, потому что строка выше, чем символ шириной
      const sy = Math.round(rows / 2 + (p[1] - midY) * scale * aspect);

      if (sx < 0 || sx >= cols || sy < 0 || sy >= rows) continue;

      const o = sx + cols * sy;
      if (p[2] <= zBuf[o]) continue;
      zBuf[o] = p[2];
      out[o] = RAMP[Math.round(p[3])];
    }

    let html = "";
    for (let r = 0; r < rows; r += 1) {
      const line = out.slice(r * cols, (r + 1) * cols).join("");
      // сначала срезаем хвостовые пробелы, потом добавляем разметку:
      // иначе обрезка сносит закрывающий тег и зелёным становится вся строка
      html += (line.replace(/\s+$/, "") || "") + "\n";
    }
    stage.innerHTML = html;
  };

  const tick = (now) => {
    if (!last) last = now;
    if (visible && now - last >= 41) {
      last = now;
      B += 0.028;
      // наклон плавно «дышит» около 0.6 — тор не встаёт в профиль
      A = 0.6 + Math.sin(B * 0.7) * 0.16;
      render();
    }
    raf = requestAnimationFrame(tick);
  };

  let resizeRaf = 0;
  const remeasure = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      grid();
      render();
    });
  };

  grid();
  render();
  window.addEventListener("resize", remeasure, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

  if (reduce) return;

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { visible = e.isIntersecting; });
    }, { threshold: 0.05 });
    io.observe(stage);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  });

  raf = requestAnimationFrame(tick);

  if (cycleEl) {
    const steps = ["design → code → launch", "макет → вёрстка → запуск", "идея → прототип → продакшн"];
    let k = 0;
    window.setInterval(() => {
      k = (k + 1) % steps.length;
      cycleEl.textContent = steps[k];
    }, 3600);
  }
})();
