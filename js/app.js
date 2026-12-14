/* ==========================================================================
   APPLICATION BOOTSTRAP & NAVIGATION / PREVIEW MODE CONTROLLER
   ========================================================================== */

(function (ns) {
  const { CONFIG, Store, Render, CMS, Utils } = ns;

  let currentState = null;
  let activeSkillCategory = "All";
  let isThemeAnimating = false;

  const THEME_ICONS = {
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
  };

  function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

    const btn = document.getElementById("themeToggleBtn");
    const icon = document.getElementById("themeIcon");

    if (btn) {
      const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", nextLabel);
      btn.setAttribute("title", nextLabel);
    }
    if (icon) {
      icon.innerHTML = isDark ? THEME_ICONS.sun : THEME_ICONS.moon;
    }

    try {
      window.localStorage.setItem(CONFIG.THEME_PREF_KEY, isDark ? "dark" : "light");
    } catch (_) {
      // Ignore storage errors for theme preference
    }
  }

  // The circle grows from the button. This is the shared fallback for browsers
  // without View Transitions, and for any View Transition that fails.
  function runLayerExpansion(x, y, endRadius, nextTheme, durationMs) {
    const diameter = Math.ceil(endRadius * 2) + 2;
    const layer = document.createElement("div");
    layer.className = "theme-expansion-layer";
    layer.style.left = `${x}px`;
    layer.style.top = `${y}px`;
    layer.style.width = `${diameter}px`;
    layer.style.height = `${diameter}px`;
    layer.style.backgroundColor = nextTheme === "dark" ? "#0c0c0c" : "#ffffff";
    document.body.appendChild(layer);

    // Start at a small but visible size, so the first frame already shows a
    // tiny circle at the button instead of nothing at all.
    const expandAnim = layer.animate(
      {
        transform: [
          "translate3d(-50%, -50%, 0) scale3d(0.06, 0.06, 1)",
          "translate3d(-50%, -50%, 0) scale3d(1, 1, 1)"
        ],
        opacity: [0.97, 1]
      },
      {
        duration: Math.max(durationMs - 120, 300),
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards"
      }
    );

    return expandAnim.finished
      .catch(() => {})
      .then(() => {
        applyTheme(nextTheme);
        const fadeAnim = layer.animate(
          { opacity: [1, 0] },
          { duration: 120, easing: "ease-out", fill: "forwards" }
        );
        return fadeAnim.finished.catch(() => {});
      })
      .then(() => layer.remove());
  }

  async function toggleThemeWithExpansion(triggerEl) {
    if (isThemeAnimating) return;
    const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";

    const viewWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewHeight = window.innerHeight || document.documentElement.clientHeight;

    let x = viewWidth / 2;
    let y = viewHeight / 2;
    if (triggerEl && triggerEl.getBoundingClientRect) {
      const rect = triggerEl.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    // Measure against the full viewport so the circle always covers every
    // corner, including on tablets and in landscape.
    let endRadius = Math.ceil(
      Math.hypot(Math.max(x, viewWidth - x), Math.max(y, viewHeight - y)) + 2
    );
    if (!isFinite(endRadius) || endRadius <= 0) {
      endRadius = Math.ceil(Math.hypot(viewWidth, viewHeight));
    }

    const isMobileLayout = window.matchMedia("(max-width: 1024px), (pointer: coarse)").matches;
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Phones and tablets run for about 2 seconds so the expansion is easy to
    // follow. Desktops keep a shorter run. With "reduce motion" on, the circle
    // still shows, but it runs much faster.
    const revealDuration = reducedMotion ? 700 : isMobileLayout ? 2000 : 1200;
    const startViewTransition =
      typeof document.startViewTransition === "function" ? document.startViewTransition.bind(document) : null;
    const canUseViewTransition = Boolean(startViewTransition) && !reducedMotion;

    isThemeAnimating = true;
    document.documentElement.classList.add("theme-transitioning");

    try {
      // Phones (Chrome/Android) and iPads/iPhones (Safari 18+) support View
      // Transitions, so they get the true page reveal, not a flat wipe.
      if (canUseViewTransition) {
        let themeApplied = false;
        try {
          const transition = startViewTransition(() => {
            themeApplied = true;
            applyTheme(nextTheme);
          });
          await transition.ready;
          const anim = document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`
              ]
            },
            {
              duration: revealDuration,
              // An ease-in-out curve spreads the growth over the whole run. A
              // fast-out curve covers the screen early and then stands still.
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)"
            }
          );
          await anim.finished;
          await transition.finished;
          return;
        } catch (_) {
          // A failed View Transition must not skip the animation. If the theme
          // is already swapped there is nothing left to reveal, so only fall
          // back when the swap did not happen.
          if (themeApplied) {
            if (getCurrentTheme() !== nextTheme) applyTheme(nextTheme);
            return;
          }
        }
      }

      // GPU transform-composited circular expansion (older browsers, or when
      // View Transitions are off).
      await runLayerExpansion(x, y, endRadius, nextTheme, revealDuration);
    } finally {
      document.documentElement.classList.remove("theme-transitioning");
      isThemeAnimating = false;
    }
  }

  // Keep the full name on one line by shrinking the title until it fits its column.
  function setupHeroTitleFit() {
    const title = document.getElementById("heroName");
    if (!title) return;

    const fit = () => {
      const parent = title.parentElement;
      if (!parent) return;

      title.style.fontSize = "";
      const available = parent.clientWidth;
      let size = parseFloat(window.getComputedStyle(title).fontSize);
      if (!available || !size) return;

      let guard = 0;
      while (title.scrollWidth > available && size > 12 && guard < 200) {
        size -= 1;
        title.style.fontSize = `${size}px`;
        guard += 1;
      }
    };

    fit();
    window.addEventListener("resize", fit);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit).catch(() => {});
    }
  }

  function setupNavigation() {
    const header = document.getElementById("siteHeader");
    const navToggle = document.getElementById("navToggle");
    const mobileNav = document.getElementById("mobileNav");

    if (navToggle && mobileNav) {
      navToggle.addEventListener("click", () => {
        const expanded = navToggle.getAttribute("aria-expanded") === "true";
        navToggle.setAttribute("aria-expanded", String(!expanded));
        mobileNav.hidden = expanded;
      });

      mobileNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          navToggle.setAttribute("aria-expanded", "false");
          mobileNav.hidden = true;
        });
      });
    }

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));

    function onScroll() {
      if (header) {
        header.classList.toggle("is-scrolled", window.scrollY > 12);
      }

      const scrollPos = window.scrollY + 130;
      let activeId = "";
      for (const sec of sections) {
        if (sec.offsetTop <= scrollPos) {
          activeId = sec.id;
        }
      }

      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        link.classList.toggle("is-active", href === `#${activeId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function setupSkillFilters() {
    const filterBar = document.getElementById("skillFilterBar");
    if (!filterBar) return;

    filterBar.addEventListener("click", (e) => {
      const tab = e.target.closest(".filter-tab");
      if (!tab) return;

      activeSkillCategory = tab.dataset.category || "All";
      filterBar.querySelectorAll(".filter-tab").forEach((btn) => {
        const selected = btn === tab;
        btn.classList.toggle("is-active", selected);
        btn.setAttribute("aria-selected", String(selected));
      });

      Render.renderSkills(currentState, activeSkillCategory);
    });
  }

  function setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;

      const lightboxBackdrop = document.getElementById("lightboxBackdrop");
      const mobileNav = document.getElementById("mobileNav");
      const navToggle = document.getElementById("navToggle");

      if (lightboxBackdrop && !lightboxBackdrop.hidden) {
        CMS.closeLightbox();
      } else if (mobileNav && !mobileNav.hidden) {
        mobileNav.hidden = true;
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  async function init() {
    const yearEl = document.getElementById("footerYear");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    currentState = ns.createDefaultState();
    applyTheme(getCurrentTheme());

    document.getElementById("themeToggleBtn")?.addEventListener("click", (e) => {
      toggleThemeWithExpansion(e.currentTarget);
    });

    document.getElementById("printResumeBtn")?.addEventListener("click", () => {
      window.print();
    });

    setupNavigation();
    setupSkillFilters();
    setupKeyboardShortcuts();

    CMS.initCMS({
      getState: () => currentState,
      setState: (next) => {
        currentState = next;
      },
      getActiveSkillCategory: () => activeSkillCategory
    });

    try {
      currentState = await Store.load();
    } catch (err) {
      Utils.showToast("Could not load saved portfolio data; using fresh template.", "error");
      currentState = ns.createDefaultState();
    }

    Render.renderAll(currentState, activeSkillCategory);
    setupHeroTitleFit();
    document.documentElement.dataset.appReady = "1";
  }

  document.addEventListener("DOMContentLoaded", init);
})(window.CarlPortfolio);
