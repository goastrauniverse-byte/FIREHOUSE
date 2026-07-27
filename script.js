(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const progress = document.querySelector("#progress i");
  const linkEls = [...document.querySelectorAll(".nav__links a")];
  const sections = [...document.querySelectorAll("section[id]")];

  /* ---------- Sticky nav + scroll progress + active link (rAF throttled) ---------- */
  let ticking = false;
  const update = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
    if (progress) progress.style.width = pct + "%";
    nav.classList.toggle("is-scrolled", window.scrollY > 8);

    const y = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0]?.id;
    for (const s of sections) if (s.offsetTop <= y) current = s.id;
    for (const a of linkEls) {
      a.classList.toggle("is-active", a.getAttribute("href") === "#" + current);
    }
    ticking = false;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  /* ---------- Mobile nav ---------- */
  const closeNav = () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  };
  navToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks?.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeNav();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });

  /* ---------- Scroll reveal with stagger ---------- */
  const revealSelectors =
    ".section__head, .split__main, .split__aside, .score, .finding, .findings__title, .ice, .lever, .band-visual, .arch, .ns, .rep-stat, .rep-copy, .phase, .wins li, .close, .stat";
  const revealEls = [...document.querySelectorAll(revealSelectors)];

  if (prefersReduced) {
    revealEls.forEach((el) => el.classList.add("is-in"));
  } else {
    revealEls.forEach((el) => el.classList.add("reveal"));

    // stagger siblings within the same grid/container
    const groupMap = new Map();
    revealEls.forEach((el) => {
      const parent = el.parentElement;
      const arr = groupMap.get(parent) || [];
      arr.push(el);
      groupMap.set(parent, arr);
    });
    groupMap.forEach((arr) => {
      arr.forEach((el, i) => el.style.setProperty("--d", Math.min(i, 6) * 80 + "ms"));
    });

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- ICE table bar animation ---------- */
  const ice = document.querySelector(".ice");
  if (ice) {
    const iceIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            iceIo.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.2 }
    );
    iceIo.observe(ice);
  }

  /* ---------- Animated counters + score rings ---------- */
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  const runCounter = (el) => {
    const target = Number(el.getAttribute("data-count")) || 0;
    if (prefersReduced) {
      el.textContent = String(target);
      return;
    }
    const duration = 1300;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * easeOutCubic(t)));
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = String(target);
    };
    requestAnimationFrame(step);
  };

  const counters = [...document.querySelectorAll("[data-count]")];
  const countIo = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        // trigger ring fill for scorecards
        el.closest(".score")?.classList.add("is-in");
        runCounter(el);
        countIo.unobserve(el);
      }
    },
    { threshold: 0.5 }
  );
  counters.forEach((el) => countIo.observe(el));

  /* ---------- Pointer-reactive hero visual (desktop, motion-safe) ---------- */
  const tiltEl = document.querySelector("[data-tilt]");
  if (tiltEl && !prefersReduced && window.matchMedia("(pointer:fine)").matches) {
    const strength = 8;
    let raf = null;
    const onMove = (e) => {
      const r = tiltEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        tiltEl.style.transform =
          `perspective(1000px) rotateY(${px * strength}deg) rotateX(${-py * strength}deg)`;
      });
    };
    const reset = () => {
      if (raf) cancelAnimationFrame(raf);
      tiltEl.style.transform = "";
    };
    tiltEl.addEventListener("pointermove", onMove);
    tiltEl.addEventListener("pointerleave", reset);
  }
})();
