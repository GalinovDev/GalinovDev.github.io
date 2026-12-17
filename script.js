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

/* ---------- ASCII-анимация: вращающийся тор ---------- */
(() => {
  const stage = document.getElementById("asciiStage");
  const cycleEl = document.getElementById("asciiCycle");
  if (!stage) return;

  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Канонический рендер тора (как в donut.c): R1 — труба, R2 — кольцо.
  const RAMP = ".,-~:;=!*#$@";
  const R1 = 1;
  const R2 = 2;
  const K2 = 5;

  const J_STEP = 0.085;
  const I_STEP = 0.03;

  let A = 0.6;
  let B = 0.4;
  let raf = 0;
  let last = 0;
  let cols = 40;
  let rows = 22;
  let visible = true;

  const grid = () => {
    const cs = getComputedStyle(stage);
    const fs = parseFloat(cs.fontSize) || 10;
    const lh = parseFloat(cs.lineHeight) || fs;
    cols = Math.max(24, Math.floor(stage.clientWidth / (fs * 0.6)));
    rows = Math.max(12, Math.floor(stage.clientHeight / lh));
  };

  const render = () => {
    const cs = getComputedStyle(stage);
    const fsPx = parseFloat(cs.fontSize) || 10;
    const lhPx = parseFloat(cs.lineHeight) || fsPx;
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

        const n = (st * sinA - sp * ct * cosA) * cosB - sp * ct * sinA - st * cosA - cp * ct * sinB;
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
      html += (line.replace(/\s+$/, "") || "") + "\n";
    }
    stage.innerHTML = html;
  };

  const tick = (now) => {
    if (!last) last = now;
    if (visible && now - last >= 41) {
      last = now;
      B += 0.028;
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
