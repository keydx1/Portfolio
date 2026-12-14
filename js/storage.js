/* ==========================================================================
   PERSISTENCE REPOSITORY (IndexedDB Primary + localStorage Fallback)
   Cleanly structured so it can be swapped for a REST/GraphQL backend later.
   ========================================================================== */

(function (ns) {
  const { CONFIG, createDefaultState } = ns;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"));
        return;
      }

      const timer = window.setTimeout(() => {
        reject(new Error("IndexedDB open timed out"));
      }, 1500);

      const request = window.indexedDB.open(CONFIG.IDB_NAME, CONFIG.IDB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(CONFIG.IDB_STORE)) {
          db.createObjectStore(CONFIG.IDB_STORE);
        }
      };

      request.onsuccess = () => {
        window.clearTimeout(timer);
        resolve(request.result);
      };
      request.onerror = () => {
        window.clearTimeout(timer);
        reject(request.error || new Error("Failed to open IndexedDB"));
      };
      request.onblocked = () => {
        window.clearTimeout(timer);
        reject(new Error("IndexedDB open blocked"));
      };
    });
  }

  async function idbGet(key) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CONFIG.IDB_STORE, "readonly");
      const store = tx.objectStore(CONFIG.IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }

  async function idbSet(key, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CONFIG.IDB_STORE, "readwrite");
      const store = tx.objectStore(CONFIG.IDB_STORE);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }

  // Generic "example" URLs that ship with the template. If one of these was
  // already saved in the browser, it is upgraded to the current default so the
  // site stops showing a placeholder profile link.
  const PLACEHOLDER_SOCIAL_URLS = [
    "https://www.facebook.com",
    "https://www.instagram.com",
    "https://github.com"
  ];

  function normalizeSavedSocials(saved, defaultSocials) {
    if (!Array.isArray(saved) || saved.length === 0) {
      return defaultSocials;
    }

    return saved.map((item) => {
      const fallback = defaultSocials.find((entry) => entry.id === item.id);
      const url = typeof item.url === "string" ? item.url.trim() : "";
      const isPlaceholder = PLACEHOLDER_SOCIAL_URLS.includes(url.replace(/\/+$/, ""));
      return fallback && isPlaceholder ? { ...item, url: fallback.url } : item;
    });
  }

  function mergeWithDefaults(raw) {
    const defaults = createDefaultState();
    if (!raw || typeof raw !== "object") {
      return defaults;
    }

    const mergedProfile = { ...defaults.profile, ...(raw.profile || {}) };
    if (mergedProfile.name === "Carl Alcantara" || mergedProfile.name === "Carl Ivan Alcantara") {
      mergedProfile.name = defaults.profile.name;
    }
    if (typeof mergedProfile.tagline === "string" && mergedProfile.tagline.includes("Use Edit Mode")) {
      mergedProfile.tagline = defaults.profile.tagline;
    }
    if (!mergedProfile.location || mergedProfile.location === "Location not set") {
      mergedProfile.location = defaults.profile.location;
    }


    return {
      version: defaults.version,
      updatedAt: raw.updatedAt || defaults.updatedAt,
      profile: mergedProfile,
      about: { ...defaults.about, ...(raw.about || {}) },
      // Skills come from code only, so the deployed site always matches
      // js/config.js and saved copies cannot change the skill list.
      skills: defaults.skills.slice(),
      certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
      achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
      // Projects come from code only, so the deployed site always matches
      // js/config.js and saved copies cannot duplicate a project.
      projects: defaults.projects.slice(),
      resume:
        raw.resume && typeof raw.resume === "object" && raw.resume.dataUrl ? raw.resume : defaults.resume,
      contact: {
        ...defaults.contact,
        ...(raw.contact || {}),
        socials: normalizeSavedSocials(raw.contact?.socials, defaults.contact.socials)
      },
      messages: Array.isArray(raw.messages) ? raw.messages : []
    };
  }

  const PortfolioStore = {
    async load() {
      try {
        const idbData = await idbGet(CONFIG.IDB_RECORD_KEY);
        if (idbData) {
          return mergeWithDefaults(idbData);
        }
      } catch (err) {
        console.warn("IndexedDB load fallback triggered:", err);
      }

      try {
        const raw = window.localStorage.getItem(CONFIG.STORAGE_KEY);
        if (raw) {
          return mergeWithDefaults(JSON.parse(raw));
        }
      } catch (err) {
        console.warn("localStorage load failed:", err);
      }

      return createDefaultState();
    },

    async save(state) {
      const payload = {
        ...state,
        updatedAt: new Date().toISOString()
      };

      let savedToIDB = false;
      try {
        await idbSet(CONFIG.IDB_RECORD_KEY, payload);
        savedToIDB = true;
      } catch (err) {
        console.warn("IndexedDB save failed, trying localStorage:", err);
      }

      try {
        window.localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(payload));
        return payload;
      } catch (err) {
        if (savedToIDB) {
          // Strip oversized images only from localStorage mirror if quota is exceeded
          try {
            const lightCopy = JSON.parse(JSON.stringify(payload));
            lightCopy.profile.photo = lightCopy.profile.photo ? "[stored-in-idb]" : "";
            window.localStorage.setItem(CONFIG.STORAGE_KEY + "_meta", JSON.stringify({ updatedAt: payload.updatedAt }));
          } catch (_) {
            // Ignore mirror failure when IDB succeeded
          }
          return payload;
        }
        throw new Error("Unable to save changes: browser storage quota exceeded.");
      }
    },

    async reset() {
      const fresh = createDefaultState();
      await this.save(fresh);
      return fresh;
    },

    validateImportedPayload(parsed) {
      if (!parsed || typeof parsed !== "object") {
        throw new Error("Invalid portfolio JSON file.");
      }
      if (!parsed.profile && !parsed.about && !Array.isArray(parsed.skills)) {
        throw new Error("JSON file does not match the portfolio schema.");
      }
      return mergeWithDefaults(parsed);
    }
  };

  ns.Store = PortfolioStore;
})(window.CarlPortfolio);
