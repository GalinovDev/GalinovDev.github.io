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
