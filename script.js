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

  /* header, progress, ticker, steps, manifesto — one rAF loop */
  const header = $("#header");
  const ticker = $("[data-ticker]");
  const steps = $("[data-steps]");
  const stepItems = steps ? $$(".step", steps) : [];
  let lastY = window.scrollY, tickerX = 0, tickerDir = -1, ticking = false;

  const onScroll = () => {
    const sy = window.scrollY;
    const max = doc.scrollHeight - window.innerHeight;
    doc.style.setProperty("--p", max > 0 ? (sy / max).toFixed(4) : 0);

    if (header) {
      header.classList.toggle("is-scrolled", sy > 20);
      const down = sy > lastY;
      header.classList.toggle("is-hidden", down && sy > 400 && !document.body.classList.contains("menu-open"));
    }
    if (sy !== lastY) tickerDir = sy > lastY ? -1 : 1;
    lastY = sy;

    const vh = window.innerHeight;
    if (steps) {
      const r = steps.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height + vh * 0.2)));
      steps.style.setProperty("--sp", k.toFixed(3));
      stepItems.forEach((s, i) => s.classList.toggle("is-active", k >= i / stepItems.length + 0.02));
    }
    if (scrubWords.length && !reduce) {
      const r = scrub.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(k * scrubWords.length);
      scrubWords.forEach((w, i) => w.classList.toggle("on", i < n));
    }
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
  if (reduce) scrubWords.forEach(w => w.classList.add("on"));

  if (ticker && !reduce) {
    let half = ticker.scrollWidth / 2;
    window.addEventListener("resize", () => { half = ticker.scrollWidth / 2; });
    let speed = 0.6;
    const loop = () => {
      tickerX += speed * tickerDir;
      if (tickerX <= -half) tickerX += half;
      if (tickerX > 0) tickerX -= half;
      ticker.style.transform = `translate3d(${tickerX}px,0,0)`;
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

  /* spotlight follows pointer */
  window.addEventListener("pointermove", e => {
    doc.style.setProperty("--mx", e.clientX + "px");
    doc.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });

  /* custom cursor */
  const cursor = $(".cursor");
  if (cursor) {
    document.body.classList.add("has-cursor");
    const dot = $(".cursor-dot", cursor), ring = $(".cursor-ring", cursor);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; cursor.classList.remove("is-hidden"); }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
    const loop = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.addEventListener("pointerover", e => {
      cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .service, [data-tilt]"));
    });
  }

  /* magnetic buttons */
  $$("[data-magnetic]").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.22}px, ${y * 0.3}px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
      el.style.transform = "";
      setTimeout(() => { el.style.transition = ""; }, 600);
    });
  });

  /* tilt card */
  $$("[data-tilt]").forEach(wrap => {
    const plate = wrap.firstElementChild;
    wrap.addEventListener("pointermove", e => {
      const r = wrap.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      plate.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
      plate.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
      plate.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      plate.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    });
    wrap.addEventListener("pointerleave", () => {
      plate.style.setProperty("--rx", "0deg");
      plate.style.setProperty("--ry", "0deg");
    });
  });
})();
