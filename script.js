const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const header = document.getElementById("header");
const menu = document.getElementById("menu");
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");

/* шапка: мягкая тень-размытие при прокрутке (без линии) */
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

/* появление блоков при прокрутке, с мягким стаггером внутри группы */
const revealItems = document.querySelectorAll(".reveal");
revealItems.forEach((item) => {
  const prev = item.previousElementSibling;
  if (prev && prev.classList.contains("reveal")) {
    const prevDelay = parseFloat(prev.dataset.stagger || "0") || 0;
    const delay = Math.min(prevDelay + 70, 420);
    item.dataset.stagger = String(delay);
    item.style.setProperty("--reveal-delay", delay + "ms");
  }
});

/* разбивка заголовков на слова: каждое слово выезжает из-под маски */
const splitItems = document.querySelectorAll("[data-split]");
splitItems.forEach((el) => {
  const walk = (node, delayRef) => {
    const kids = Array.from(node.childNodes);
    kids.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent;
        if (!text.trim()) {
          child.textContent = text.replace(/\s+/g, " ");
          return;
        }
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (!part.trim()) {
            frag.appendChild(document.createTextNode(" "));
            return;
          }
          const word = document.createElement("span");
          word.className = "word";
          const inner = document.createElement("span");
          inner.className = "word-inner";
          inner.textContent = part;
          inner.style.setProperty("--word-delay", delayRef.i * 55 + "ms");
          delayRef.i += 1;
          word.appendChild(inner);
          frag.appendChild(word);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child, delayRef);
      }
    });
  };
  if (!reduceMotion) walk(el, { i: 0 });
});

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

/* заголовки без класса reveal тоже должны проигрываться при входе в экран */
if ("IntersectionObserver" in window && !reduceMotion) {
  const splitObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          splitObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 }
  );
  splitItems.forEach((item) => splitObserver.observe(item));
}

/* лёгкий параллакс фоновых надписей */
(() => {
  const layers = document.querySelectorAll(".section-ghost, .works-bg");
  if (!layers.length || reduceMotion) return;
  let raf = 0;
  const paint = () => {
    raf = 0;
    const vh = window.innerHeight;
    layers.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const progress = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.translate = `0 ${(progress * -46).toFixed(1)}px`;
    });
  };
  window.addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(paint);
  }, { passive: true });
  paint();
})();

/* счётчики в строке фактов: считаем от нуля до значения при появлении */
(() => {
  const counters = document.querySelectorAll("[data-count]");
  if (!counters.length) return;
  const run = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) { el.textContent = String(target); return; }
    const duration = 900;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          run(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  } else {
    counters.forEach(run);
  }
})();

/* 3D-наклон карточек за курсором */
(() => {
  if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll("[data-tilt]").forEach((el) => {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    const apply = () => {
      raf = 0;
      el.style.transform = `perspective(900px) rotateX(${ty.toFixed(2)}deg) rotateY(${tx.toFixed(2)}deg)`;
    };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tx = px * 9;
      ty = -py * 9;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
  });
})();

/* ---------- 3D-модель в карточке hero ---------- */
(() => {
  const canvas = document.getElementById("heroModel");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const R = 1;
  const LAT = 9;
  const LON = 14;
  const pts = [];

  // вершины-точки сферы + линии широт и долгот
  const rotate = (x, y, z, ax, ay) => {
    const cosY = Math.cos(ay); const sinY = Math.sin(ay);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const cosX = Math.cos(ax); const sinX = Math.sin(ax);
    const y1 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    return [x1, y1, z2];
  };

  const lines = [];
  for (let la = 1; la < LAT; la += 1) {
    const phi = (la / LAT) * Math.PI - Math.PI / 2;
    const r = Math.cos(phi);
    const y = Math.sin(phi);
    let prev = null;
    for (let lo = 0; lo <= 48; lo += 1) {
      const th = (lo / 48) * Math.PI * 2;
      const p = [r * Math.cos(th), y, r * Math.sin(th)];
      if (prev) lines.push([prev, p, la % 3 === 0 ? 0.75 : 0.32]);
      prev = p;
    }
  }
  for (let lo = 0; lo < LON; lo += 1) {
    const th = (lo / LON) * Math.PI * 2;
    const cx = Math.cos(th);
    const cz = Math.sin(th);
    let prev = null;
    for (let la = 0; la <= 32; la += 1) {
      const phi = (la / 32) * Math.PI - Math.PI / 2;
      const p = [Math.cos(phi) * cx, Math.sin(phi), Math.cos(phi) * cz];
      if (prev) lines.push([prev, p, lo % 3 === 0 ? 0.6 : 0.26]);
      prev = p;
    }
  }
  // «орбита» — кольцо вокруг сферы
  let orbPrev = null;
  for (let i = 0; i <= 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const p = [Math.cos(a) * 1.35, Math.sin(a) * 0.22, Math.sin(a) * 0.55];
    if (orbPrev) lines.push([orbPrev, p, 0.9]);
    orbPrev = p;
  }

  let W = 1; let H = 1; let dpr = 1;
  const dMax = 2;
  let angX = 0.5; let angY = 0;
  let targetX = 0.5; let targetY = 0;
  let raf = 0; let last = 0; let visible = true;

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, dMax);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H / 2;
    const scale = Math.min(W, H) * 0.36;
    const FOV = 4;

    ctx.lineWidth = 1;
    for (let i = 0; i < lines.length; i += 1) {
      const [a, b, alpha] = lines[i];
      const pa = rotate(a[0], a[1], a[2], angX, angY);
      const pb = rotate(b[0], b[1], b[2], angX, angY);
      const za = pa[2]; const zb = pb[2];
      const depth = (za + zb) / 2;
      const pa2 = FOV / (FOV - za);
      const pb2 = FOV / (FOV - zb);
      const ax = cx + pa[0] * pa2 * scale;
      const ay = cy + pa[1] * pa2 * scale;
      const bx = cx + pb[0] * pb2 * scale;
      const by = cy + pb[1] * pb2 * scale;
      const fade = Math.max(0.08, Math.min(1, (depth + 1) / 2));
      ctx.strokeStyle = `rgba(216, 199, 174, ${(alpha * fade * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // точка на орбите
    const t = angY * 1.6;
    const op = rotate(Math.cos(t) * 1.35, Math.sin(t) * 0.22, Math.sin(t) * 0.55, angX, angY);
    const op2 = FOV / (FOV - op[2]);
    const ox = cx + op[0] * op2 * scale;
    const oy = cy + op[1] * op2 * scale;
    ctx.fillStyle = "rgba(216, 199, 174, 0.95)";
    ctx.beginPath();
    ctx.arc(ox, oy, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(216, 199, 174, 0.25)";
    ctx.beginPath();
    ctx.arc(ox, oy, 6, 0, Math.PI * 2);
    ctx.fill();
  };

  const tick = (now) => {
    if (!last) last = now;
    if (visible && now - last >= 33) {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      angY += dt * 0.55;
      angX += (targetX - angX) * Math.min(1, dt * 3);
      draw();
    }
    raf = requestAnimationFrame(tick);
  };

  measure();
  draw();
  window.addEventListener("resize", () => {
    measure();
    draw();
  }, { passive: true });

  if (reduceMotion) return;

  if (window.matchMedia("(hover: hover)").matches) {
    window.addEventListener("pointermove", (e) => {
      targetX = 0.5 + (e.clientY / window.innerHeight - 0.5) * 0.9;
    }, { passive: true });
  }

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
})();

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
