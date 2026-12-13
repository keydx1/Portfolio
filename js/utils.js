/* ==========================================================================
   UTILITIES: SANITIZATION, VALIDATION, FILE PREVIEW, TOASTS & ANIMATIONS
   ========================================================================== */

(function (ns) {
  const { CONFIG } = ns;

  function escapeHTML(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix = "item") {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `${prefix}_${window.crypto.randomUUID()}`;
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function formatDateDisplay(value) {
    if (!value) return "Date not specified";
    // Handle YYYY-MM or YYYY-MM-DD cleanly without timezone shift
    const parts = String(value).split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (parts.length === 2) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      if (months[monthIdx]) return `${months[monthIdx]} ${year}`;
    }
    if (parts.length === 3) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (months[monthIdx] && !Number.isNaN(day)) {
        return `${months[monthIdx]} ${day}, ${year}`;
      }
    }
    return value;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  }

  function normalizeSafeUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return "";
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function validateImageFile(file) {
    if (!file) {
      return { valid: false, error: "No file selected." };
    }
    if (!CONFIG.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: "Unsupported file format. Please upload a JPG, PNG, WEBP, or GIF image."
      };
    }
    if (file.size > CONFIG.MAX_IMAGE_SIZE_BYTES) {
      return {
        valid: false,
        error: `Image size (${formatBytes(file.size)}) exceeds the 5 MB limit.`
      };
    }
    return { valid: true, error: null };
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        reject(new Error(validation.error));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({
        dataUrl: reader.result,
        name: file.name,
        size: file.size,
        type: file.type
      });
      reader.onerror = () => reject(new Error("Failed to read the selected image file."));
      reader.readAsDataURL(file);
    });
  }

  function showToast(message, type = "success", title = "") {
    const region = document.getElementById("toastRegion");
    if (!region) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type === "error" ? "error" : "success"}`;
    toast.setAttribute("role", "status");

    const badgeText = title || (type === "error" ? "Notice / Error" : "Saved");
    toast.innerHTML = `
      <div>
        <span class="toast-badge">${escapeHTML(badgeText)}</span>
        <span>${escapeHTML(message)}</span>
      </div>
      <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
    `;

    const dismiss = () => {
      if (toast.parentNode) {
        toast.remove();
      }
    };

    toast.querySelector(".toast-close").addEventListener("click", dismiss);
    region.appendChild(toast);

    window.setTimeout(dismiss, 4500);
  }

  let revealObserver = null;
  function observeReveals() {
    const items = document.querySelectorAll(".reveal-item:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
    }

    items.forEach((el) => revealObserver.observe(el));
  }

  ns.Utils = {
    escapeHTML,
    uid,
    formatDateDisplay,
    formatBytes,
    isValidEmail,
    normalizeSafeUrl,
    validateImageFile,
    readFileAsDataURL,
    showToast,
    observeReveals
  };
})(window.CarlPortfolio);
