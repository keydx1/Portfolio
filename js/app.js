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

  async function toggleThemeWithExpansion(triggerEl) {
    if (isThemeAnimating) return;
    const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || !triggerEl) {
      applyTheme(nextTheme);
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (typeof document.startViewTransition === "function") {
      isThemeAnimating = true;
      document.documentElement.classList.add("theme-transitioning");
      try {
        const transition = document.startViewTransition(() => {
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
            duration: 1000,
            easing: "cubic-bezier(0.25, 0.8, 0.25, 1)",
            pseudoElement: "::view-transition-new(root)"
          }
        );
        await Promise.all([anim.finished, transition.finished]);
      } catch (_) {
        applyTheme(nextTheme);
      } finally {
        document.documentElement.classList.remove("theme-transitioning");
        isThemeAnimating = false;
      }
      return;
    }

    // GPU transform-composited circular expansion fallback
    isThemeAnimating = true;
    document.documentElement.classList.add("theme-transitioning");
    const diameter = Math.ceil(endRadius * 2);
    const layer = document.createElement("div");
    layer.className = "theme-expansion-layer";
    layer.style.left = `${x}px`;
    layer.style.top = `${y}px`;
    layer.style.width = `${diameter}px`;
    layer.style.height = `${diameter}px`;
    layer.style.backgroundColor = nextTheme === "dark" ? "#0c0c0c" : "#ffffff";
    document.body.appendChild(layer);

    const expandAnim = layer.animate(
      {
        transform: [
          "translate(-50%, -50%) scale(0) translateZ(0)",
          "translate(-50%, -50%) scale(1) translateZ(0)"
        ]
      },
      {
        duration: 1000,
        easing: "cubic-bezier(0.25, 0.8, 0.25, 1)",
        fill: "forwards"
      }
    );

    try {
      await expandAnim.finished;
      applyTheme(nextTheme);
      const fadeAnim = layer.animate(
        { opacity: [1, 0] },
        { duration: 160, easing: "ease-out", fill: "forwards" }
      );
      await fadeAnim.finished;
    } finally {
      layer.remove();
      document.documentElement.classList.remove("theme-transitioning");
      isThemeAnimating = false;
    }
  }

  function setPreviewMode(enabled) {
    document.body.classList.toggle("preview-mode", enabled);
    document.body.classList.toggle("cms-active", !enabled);

    const btn = document.getElementById("togglePreviewBtn");
    const label = document.getElementById("togglePreviewLabel");
    if (btn) btn.setAttribute("aria-pressed", String(enabled));
    if (label) label.textContent = enabled ? "Edit Mode" : "Preview Mode";

    try {
      window.localStorage.setItem(CONFIG.PREVIEW_PREF_KEY, enabled ? "1" : "0");
    } catch (_) {
      // Ignore storage errors for UI preference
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

      const confirmBackdrop = document.getElementById("confirmBackdrop");
      const lightboxBackdrop = document.getElementById("lightboxBackdrop");
      const crudBackdrop = document.getElementById("crudModalBackdrop");
      const studioDrawer = document.getElementById("studioDrawer");
      const mobileNav = document.getElementById("mobileNav");
      const navToggle = document.getElementById("navToggle");

      if (confirmBackdrop && !confirmBackdrop.hidden) {
        CMS.closeConfirm(false);
      } else if (lightboxBackdrop && !lightboxBackdrop.hidden) {
        CMS.closeLightbox();
      } else if (crudBackdrop && !crudBackdrop.hidden) {
        CMS.closeCrudModal();
      } else if (studioDrawer && !studioDrawer.hidden) {
        CMS.closeStudioDrawer();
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

    try {
      const pref = window.localStorage.getItem(CONFIG.PREVIEW_PREF_KEY);
      if (pref === "1") {
        setPreviewMode(true);
      }
    } catch (_) {
      // Ignore
    }

    document.getElementById("themeToggleBtn")?.addEventListener("click", (e) => {
      toggleThemeWithExpansion(e.currentTarget);
    });

    document.getElementById("togglePreviewBtn")?.addEventListener("click", () => {
      const isPreview = document.body.classList.contains("preview-mode");
      setPreviewMode(!isPreview);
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
    document.documentElement.dataset.appReady = "1";
  }

  document.addEventListener("DOMContentLoaded", init);
})(window.CarlPortfolio);
