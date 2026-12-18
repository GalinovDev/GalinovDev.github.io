/* galinov_dev_ — interactions. Vanilla JS, no dependencies. */
(() => {
  const doc = document.documentElement;
  doc.classList.add("js");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* year */
  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();

  /* nav hover labels */
  $$(".header-nav a").forEach(a => a.setAttribute("data-label", a.textContent.trim()));

  /* split headings into words */
  $$(".split").forEach(el => {
    let i = 0;
    const walk = node => {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--i", i++);
            w.appendChild(inner);
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
  });

  /* manifesto: words for scroll scrub */
  const scrub = $("[data-scrub]");
  let scrubWords = [];
  if (scrub) {
    const walk = node => {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span");
            s.className = "sw";
            s.textContent = part;
            frag.appendChild(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(scrub);
    scrubWords = $$(".sw", scrub);
  }

  /* reveal on scroll with stagger for siblings */
  const revealTargets = $$(".reveal, .split, .hero-title");
  const groups = new Map();
  revealTargets.forEach(el => {
    if (!el.classList.contains("reveal")) return;
    const p = el.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(el);
  });
  groups.forEach(list => list.forEach((el, idx) => el.style.setProperty("--d", (idx * 0.08).toFixed(2) + "s")));

  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealTargets.forEach(el => io.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add("is-in"));
  }
  /* hero shows immediately after fonts */
  const heroTitle = $(".hero-title");
  const showHero = () => requestAnimationFrame(() => heroTitle && heroTitle.classList.add("is-in"));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(showHero); else showHero();

  /* counters */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduce) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
        const tick = t => {
          const k = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tick);
        };
        el.textContent = "0";
        requestAnimationFrame(tick);
        cio.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(c => cio.observe(c));
  }

  /* header, progress, ticker, steps, manifesto — one rAF-throttled scroll pass */
  const progress = $(".scroll-progress");
  const header = $("#header");
  const ticker = $("[data-ticker]");
  const steps = $("[data-steps]");
  const stepItems = steps ? $$(".step", steps) : [];
  let lastY = window.scrollY, tickerX = 0, tickerDir = -1, ticking = false;
  let docMax = 1, scrubN = -1;

  const measure = () => { docMax = doc.scrollHeight - window.innerHeight; };
  measure();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.body);
  window.addEventListener("resize", measure);

  const onScroll = () => {
    const sy = window.scrollY;
    const vh = window.innerHeight;

    /* reads first */
    const stepsRect = steps ? steps.getBoundingClientRect() : null;
    let scrubK = -1;
    if (scrubWords.length && !reduce) {
      const r = scrub.getBoundingClientRect();
      scrubK = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
    }

    /* writes after */
    if (progress) {
      const p = docMax > 0 ? Math.min(1, Math.max(0, sy / docMax)) : 0;
      progress.style.transform = `scaleX(${p.toFixed(4)})`;
    }
    if (header) {
      header.classList.toggle("is-scrolled", sy > 20);
      const down = sy > lastY;
      header.classList.toggle("is-hidden", down && sy > 400 && !document.body.classList.contains("menu-open"));
    }
    if (sy !== lastY) tickerDir = sy > lastY ? -1 : 1;
    lastY = sy;

    if (stepsRect) {
      const k = Math.min(1, Math.max(0, (vh * 0.75 - stepsRect.top) / (stepsRect.height + vh * 0.2)));
      steps.style.setProperty("--sp", k.toFixed(3));
      stepItems.forEach((s, i) => s.classList.toggle("is-active", k >= i / stepItems.length + 0.02));
    }
    if (scrubK >= 0) {
      const n = Math.round(scrubK * scrubWords.length);
      if (n > scrubN) {
        for (let i = Math.max(0, scrubN); i < n; i++) scrubWords[i].classList.add("on");
      } else if (n < scrubN) {
        for (let i = n; i < scrubN; i++) scrubWords[i].classList.remove("on");
      }
      scrubN = n;
    }
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
  if (reduce) scrubWords.forEach(w => w.classList.add("on"));

  if (ticker && !reduce) {
    let half = ticker.scrollWidth / 2;
    const remeasure = () => { half = ticker.scrollWidth / 2; };
    window.addEventListener("resize", remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    let visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { rootMargin: "80px" }).observe(ticker);
    }
    let last = 0;
    const loop = t => {
      const dt = last ? Math.min(64, t - last) : 16.67;
      last = t;
      if (visible) {
        tickerX += 0.6 * (dt / 16.67) * tickerDir;
        if (tickerX <= -half) tickerX += half;
        if (tickerX > 0) tickerX -= half;
        ticker.style.transform = `translate3d(${tickerX.toFixed(2)}px,0,0)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* mobile menu */
  const toggle = $("#menuToggle");
  const menu = $("#menu");
  const setMenu = open => {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    menu.setAttribute("aria-hidden", String(!open));
  };
  if (toggle && menu) {
    toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
    $$(".menu-link, .menu-bottom a", menu).forEach(a => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  }

  /* services: tap to open on touch */
  if (!finePointer) {
    $$(".service").forEach(s => s.addEventListener("click", () => {
      const was = s.classList.contains("is-open");
      $$(".service.is-open").forEach(o => o.classList.remove("is-open"));
      if (!was) s.classList.add("is-open");
    }));
  }

  /* copy handle */
  const copyBtn = $("#copyHandle");
  if (copyBtn) {
    const label = $(".copy-label", copyBtn);
    copyBtn.addEventListener("click", async () => {
      const text = copyBtn.dataset.handle;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch {}
        ta.remove();
      }
      copyBtn.classList.add("is-copied");
      label.textContent = "скопировано ✓";
      setTimeout(() => { copyBtn.classList.remove("is-copied"); label.textContent = "скопировать ник"; }, 1800);
    });
  }

  if (!finePointer || reduce) return;

  /* custom cursor + spotlight — one shared rAF loop, idle once settled */
  const cursor = $(".cursor");
  const spotlight = $(".spotlight");
  if (cursor) document.body.classList.add("has-cursor");
  const dot = cursor ? $(".cursor-dot", cursor) : null;
  const ring = cursor ? $(".cursor-ring", cursor) : null;
  let mx = innerWidth * 0.7, my = innerHeight * 0.2;
  let rx = mx, ry = my, sx = mx, sy = my;
  let pointerLoop = false;
  const pointerTick = () => {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    sx += (mx - sx) * 0.09; sy += (my - sy) * 0.09;
    if (dot) dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    if (ring) ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    if (spotlight) spotlight.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`;
    const settled = Math.abs(mx - rx) < 0.15 && Math.abs(my - ry) < 0.15
      && Math.abs(mx - sx) < 0.5 && Math.abs(my - sy) < 0.5;
    if (settled) { pointerLoop = false; return; }
    requestAnimationFrame(pointerTick);
  };
  const wakePointer = () => {
    if (!pointerLoop) { pointerLoop = true; requestAnimationFrame(pointerTick); }
  };

  window.addEventListener("pointermove", e => {
    mx = e.clientX; my = e.clientY;
    if (cursor) cursor.classList.remove("is-hidden");
    wakePointer();
  }, { passive: true });

  if (cursor) {
    document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
    document.addEventListener("pointerover", e => {
      cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .service, [data-tilt]"));
    });
  }

  /* magnetic buttons */
  $$("[data-magnetic]").forEach(el => {
    let r = null;
    el.addEventListener("pointerenter", () => { r = el.getBoundingClientRect(); });
    el.addEventListener("pointermove", e => {
      if (!r) r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.22}px, ${y * 0.3}px)`;
    });
    el.addEventListener("pointerleave", () => {
      r = null;
      el.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
      el.style.transform = "";
      setTimeout(() => { el.style.transition = ""; }, 600);
    });
  });

  /* tilt card */
  $$("[data-tilt]").forEach(wrap => {
    const plate = wrap.firstElementChild;
    let r = null;
    wrap.addEventListener("pointerenter", () => { r = wrap.getBoundingClientRect(); });
    wrap.addEventListener("pointermove", e => {
      if (!r) r = wrap.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      plate.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
      plate.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
      plate.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      plate.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    });
    wrap.addEventListener("pointerleave", () => {
      r = null;
      plate.style.setProperty("--rx", "0deg");
      plate.style.setProperty("--ry", "0deg");
    });
  });
})();
