const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const header = document.getElementById("header");
const menu = document.getElementById("menu");
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");

/* шапка: тонкая линия появляется после прокрутки */
let scrollRaf = 0;
let headerScrolled = null;
const applyScroll = () => {
  scrollRaf = 0;
  const on = window.scrollY > 16;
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

/* полоса прогресса прокрутки */
(() => {
  const bar = document.querySelector(".scroll-progress");
  if (!bar) return;
  let max = 0;
  let raf = 0;
  const measure = () => { max = document.documentElement.scrollHeight - window.innerHeight; };
  const paint = () => {
    raf = 0;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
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

/* меню */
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
  if (!menu.classList.contains("open")) return;
  menu.classList.remove("open");
  menu.setAttribute("aria-hidden", "true");
  menuToggle.classList.remove("active");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Открыть меню");
  document.body.classList.remove("menu-open");
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
};

menuToggle.addEventListener("click", () => {
  menu.classList.contains("open") ? closeMenu() : openMenu();
});
menuClose.addEventListener("click", closeMenu);
menu.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeMenu));
menu.querySelectorAll(".menu-link").forEach((link) => link.addEventListener("click", closeMenu));

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

/* появление блоков при прокрутке */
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

/* копирование telegram-ника */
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

/* ---------- ASCII-тор на canvas ---------- */
(() => {
  const canvas = document.getElementById("asciiStage");
  const cycleEl = document.getElementById("asciiCycle");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RAMP = " .:-=+*#%@";

  // Геометрия тора: R — радиус кольца, r — радиус трубы.
  // Точки и нормали считаются один раз, при каждом кадре только вращаем.
  const R = 1;
  const r = 0.34;
  const U = 96;
  const V = 40;
  const total = U * V;
  const pts = new Float32Array(total * 6); // x,y,z, nx,ny,nz

  for (let ui = 0; ui < U; ui += 1) {
    const u = (ui / U) * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let vi = 0; vi < V; vi += 1) {
      const v = (vi / V) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const o = (ui * V + vi) * 6;
      // кольцо в плоскости XZ, камера смотрит вдоль Z: при наклоне A видно отверстие
      pts[o] = (R + r * cv) * cu;
      pts[o + 1] = r * sv;
      pts[o + 2] = (R + r * cv) * su;
      pts[o + 3] = cv * cu;
      pts[o + 4] = sv;
      pts[o + 5] = cv * su;
    }
  }

  const dprMax = 1.5;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let cols = 40;
  let rows = 22;
  let cw = 1;
  let ch = 1;
  let fs = 10;
  let zBuf = new Float32Array(1);
  let bBuf = new Float32Array(1);
  let raf = 0;
  let last = 0;
  let visible = true;
  let A = 0.72;
  let B = 0;
  let pointerTilt = 0;
  let pointerTarget = 0;
  const FOV = 5.2;

  // лёгкая реакция на курсор: тор слегка наклоняется при движении по экрану
  if (!reduce && window.matchMedia("(hover: hover)").matches) {
    window.addEventListener("pointermove", (e) => {
      pointerTarget = (e.clientY / window.innerHeight - 0.5) * 0.35;
    }, { passive: true });
  }

  const measure = () => {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '500 1px "JetBrains Mono", ui-monospace, monospace';

    // плотная сетка: на 300-400px высоты получается ~44 строки
    const lineH = Math.max(7, Math.round(H / 44));
    ch = lineH;
    cw = ch * 0.6;
    fs = Math.min(ch * 1.05, cw * 1.6);
    rows = Math.max(12, Math.floor(H / ch));
    cols = Math.max(24, Math.floor(W / cw));
    zBuf = new Float32Array(cols * rows);
    bBuf = new Float32Array(cols * rows);
    ctx.font = `500 ${fs.toFixed(2)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  };

  const render = () => {
    zBuf.fill(-Infinity);
    bBuf.fill(0);

    const sinA = Math.sin(A);
    const cosA = Math.cos(A);
    const sinB = Math.sin(B);
    const cosB = Math.cos(B);

    // масштаб: тор занимает ~86% меньшей стороны
    const scale = Math.min(W, H) * 0.5 * 0.7;
    const cx = W / 2;
    const cy = H / 2;

    // свет: немного сверху-справа-спереди
    const lx = 0.55;
    const ly = -0.5;
    const lz = 0.67;
    const ll = Math.hypot(lx, ly, lz);

    for (let i = 0; i < total; i += 1) {
      const o = i * 6;
      const x = pts[o];
      const y = pts[o + 1];
      const z = pts[o + 2];
      const nx = pts[o + 3];
      const ny = pts[o + 4];
      const nz = pts[o + 5];

      // сначала вращаем вокруг собственной оси (Y), затем наклоняем (X)
      const x1 = x * cosB + z * sinB;
      const z1 = -x * sinB + z * cosB;
      const nx1 = nx * cosB + nz * sinB;
      const nz1 = -nx * sinB + nz * cosB;

      const y2 = y * cosA - z1 * sinA;
      const z2 = y * sinA + z1 * cosA;
      const ny2 = ny * cosA - nz1 * sinA;
      const nz2 = ny * sinA + nz1 * cosA;

      // перспектива: z2 больше — ближе к камере
      const denom = FOV - z2;
      if (denom <= 0.4) continue;
      const persp = FOV / denom;
      const sx = cx + x1 * persp * scale;
      const sy = cy + y2 * persp * scale;
      if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;

      const c = (sx / cw) | 0;
      const rw = (sy / ch) | 0;
      if (c < 0 || c >= cols || rw < 0 || rw >= rows) continue;
      const idx = rw * cols + c;

      const depth = z2;
      if (depth <= zBuf[idx]) continue;

      // освещение: ламберт + мягкая подсветка
      const ndl = (nx1 * lx + ny2 * ly + nz2 * lz) / ll;
      let bright = 0.12 + Math.max(0, ndl) * 0.95;
      const rim = Math.pow(1 - Math.min(1, Math.max(0, nz2)), 2) * 0.25;
      bright = Math.min(1, bright + rim);

      zBuf[idx] = depth;
      bBuf[idx] = bright;
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgb(42, 42, 255)";

    // группируем символы по уровню яркости: fillStyle меняется 11 раз за кадр, а не на каждый символ
    const glyphLevels = RAMP.length;
    for (let level = 1; level < glyphLevels; level += 1) {
      const glyph = RAMP[level];
      if (glyph === " ") continue;
      const minB = level / glyphLevels;
      const maxB = (level + 1) / glyphLevels;
      ctx.globalAlpha = 0.14 + level * 0.082;
      for (let rw = 0; rw < rows; rw += 1) {
        const py = (rw + 0.5) * ch;
        const rowOff = rw * cols;
        for (let c = 0; c < cols; c += 1) {
          const b = bBuf[rowOff + c];
          if (b < minB || (level < glyphLevels - 1 && b >= maxB)) continue;
          ctx.fillText(glyph, (c + 0.5) * cw, py);
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  let resizeRaf = 0;
  const remeasure = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      measure();
      render();
    });
  };

  measure();
  render();
  window.addEventListener("resize", remeasure, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

  if (reduce) return;

  const tick = (now) => {
    if (!last) last = now;
    if (visible && now - last >= 50) {
      const dt = Math.min(now - last, 120) / 1000;
      last = now;
      B += dt * 0.62;
      pointerTilt += (pointerTarget - pointerTilt) * Math.min(1, dt * 3);
      A = 0.72 + Math.sin(B * 0.55) * 0.12 + pointerTilt;
      render();
    }
    raf = requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { visible = e.isIntersecting; });
    }, { threshold: 0.05 });
    io.observe(canvas);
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
