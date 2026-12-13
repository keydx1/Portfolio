/* ==========================================================================
   DOM RENDERING LAYER
   Pure presentation from current portfolio state
   ========================================================================== */

(function (ns) {
  const { CONFIG, Utils } = ns;
  const { escapeHTML, formatDateDisplay, observeReveals } = Utils;

  /* Brand icons for social links (Simple Icons, CC0) */
  const SOCIAL_ICONS = {
    facebook:
      "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
    instagram:
      "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
    github:
      "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
  };

  function getSocialIcon(label) {
    const key = String(label || "").toLowerCase();
    if (key.includes("facebook") || key === "fb") return SOCIAL_ICONS.facebook;
    if (key.includes("instagram") || key === "ig") return SOCIAL_ICONS.instagram;
    if (key.includes("github") || key === "gh") return SOCIAL_ICONS.github;
    return "";
  }

  function padCount(num) {
    return String(num).padStart(2, "0");
  }

  function renderProfileAndAbout(state) {
    const { profile, about } = state;
    const photoSrc = profile.photo || CONFIG.DEFAULT_PORTRAIT_PATH;

    const heroName = document.getElementById("heroName");
    const heroTagline = document.getElementById("heroTagline");
    const heroAvailability = document.getElementById("heroAvailability");
    const headerBrandName = document.getElementById("headerBrandName");
    const footerOwnerName = document.getElementById("footerOwnerName");

    if (heroName) heroName.textContent = profile.name || "Carl Alcantara";
    if (heroTagline) heroTagline.textContent = profile.tagline || "";
    if (heroAvailability) heroAvailability.textContent = (profile.availability || "Available for Opportunities").toUpperCase();
    if (headerBrandName) headerBrandName.textContent = profile.name || "Carl Alcantara";
    if (footerOwnerName) footerOwnerName.textContent = profile.name || "Carl Alcantara";

    const heroImg = document.getElementById("heroProfileImg");
    if (heroImg) heroImg.src = photoSrc;

    const introEl = document.getElementById("aboutIntro");
    const bgEl = document.getElementById("aboutBackground");
    const intEl = document.getElementById("aboutInterests");
    const goalsEl = document.getElementById("aboutGoals");
    const objEl = document.getElementById("aboutObjectives");

    if (introEl) introEl.textContent = about.intro || "";
    if (bgEl) bgEl.textContent = about.background || "";
    if (intEl) intEl.textContent = about.interests || "";
    if (goalsEl) goalsEl.textContent = about.goals || "";
    if (objEl) objEl.textContent = about.objectives || "";
  }

  function renderMetrics(state) {
    const map = {
      metricSkills: state.skills.length,
      metricCertificates: state.certificates.length,
      metricAchievements: state.achievements.length,
      metricProjects: state.projects.length
    };
    Object.entries(map).forEach(([id, count]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = padCount(count);
    });

    const inboxBadge = document.getElementById("inboxCountBadge");
    if (inboxBadge) {
      inboxBadge.textContent = String((state.messages || []).length);
    }
  }

  function renderSkills(state, activeCategory = "All") {
    const container = document.getElementById("skillsContainer");
    if (!container) return;

    const categoriesToShow =
      activeCategory === "All"
        ? CONFIG.SKILL_CATEGORIES
        : CONFIG.SKILL_CATEGORIES.filter((cat) => cat === activeCategory);

    const filteredSkills =
      activeCategory === "All"
        ? state.skills
        : state.skills.filter((s) => s.category === activeCategory);

    if (filteredSkills.length === 0) {
      const scopeText = activeCategory === "All" ? "skills" : `${activeCategory} skills`;
      container.innerHTML = `
        <div class="empty-state-box">
          <span class="mono-label">02 / EMPTY REGISTRY</span>
          <h3>No ${escapeHTML(scopeText)} added yet</h3>
          <p>Add your technical capabilities, languages, frameworks, tools, or soft skills to populate this matrix.</p>
          <button type="button" class="btn btn-primary btn-sm cms-only" data-quick-add="skill" data-default-category="${escapeHTML(activeCategory === "All" ? "Technical Skills" : activeCategory)}">+ Add Skill</button>
        </div>
      `;
      return;
    }

    const blocksHtml = categoriesToShow
      .map((category) => {
        const items = state.skills.filter((s) => s.category === category);
        if (items.length === 0) return "";

        const cardsHtml = items
          .map((skill) => {
            const hasLevel = skill.proficiency !== null && skill.proficiency !== undefined && skill.proficiency !== "";
            const levelNum = hasLevel ? Math.max(0, Math.min(100, Number(skill.proficiency))) : null;

            return `
              <article class="skill-card reveal-item">
                <div class="skill-card-top">
                  <span class="skill-name">${escapeHTML(skill.name)}</span>
                  ${hasLevel ? `<span class="skill-level-pct">${levelNum}%</span>` : ""}
                </div>
                ${
                  hasLevel
                    ? `<div class="skill-meter" aria-label="Proficiency ${levelNum} percent"><div class="skill-meter-fill" style="width: ${levelNum}%"></div></div>`
                    : ""
                }
                <div class="item-crud-bar cms-only">
                  <button type="button" class="btn btn-xs btn-ghost" data-edit-item="skill" data-id="${escapeHTML(skill.id)}">Edit</button>
                  <button type="button" class="btn btn-xs btn-danger-outline" data-delete-item="skill" data-id="${escapeHTML(skill.id)}">Delete</button>
                </div>
              </article>
            `;
          })
          .join("");

        return `
          <div class="skill-category-block">
            <div class="skill-category-meta">
              <span class="mono-label">${padCount(items.length)} ITEMS</span>
              <h3>${escapeHTML(category)}</h3>
            </div>
            <div class="skill-items-grid">${cardsHtml}</div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = blocksHtml;
    observeReveals();
  }

  function renderCertificates(state) {
    const container = document.getElementById("certificatesContainer");
    if (!container) return;

    if (state.certificates.length === 0) {
      container.innerHTML = `
        <div class="empty-state-box" style="grid-column: 1 / -1;">
          <span class="mono-label">03 / CREDENTIALS LEDGER</span>
          <h3>No certificates uploaded yet</h3>
          <p>Upload certificate images along with title, issuing organization, and date received. Visitors can click to preview them in full view.</p>
          <button type="button" class="btn btn-primary btn-sm cms-only" data-quick-add="certificate">+ Add Certificate</button>
        </div>
      `;
      return;
    }

    container.innerHTML = state.certificates
      .map((cert) => {
        const hasImage = Boolean(cert.image);
        return `
          <article class="certificate-card reveal-item">
            ${
              hasImage
                ? `<button type="button" class="certificate-thumb-btn" data-lightbox-type="certificate" data-id="${escapeHTML(cert.id)}" aria-label="Preview certificate ${escapeHTML(cert.title)}">
                    <img src="${cert.image}" alt="${escapeHTML(cert.title)} certificate">
                    <span class="thumb-overlay-label">Preview Image</span>
                  </button>`
                : `<div class="certificate-thumb-btn">
                    <div class="certificate-no-img">NO IMAGE ATTACHED</div>
                  </div>`
            }
            <div class="certificate-body">
              <span class="mono-label">${escapeHTML(formatDateDisplay(cert.date))}</span>
              <h3 class="certificate-title">${escapeHTML(cert.title)}</h3>
              <p class="certificate-issuer">${escapeHTML(cert.issuer)}</p>
            </div>
            <div class="certificate-footer">
              ${
                hasImage
                  ? `<button type="button" class="btn btn-xs btn-secondary" data-lightbox-type="certificate" data-id="${escapeHTML(cert.id)}">Preview</button>`
                  : `<span class="mono-label">TEXT RECORD</span>`
              }
              <div class="cms-only" style="display:flex; gap:0.4rem;">
                <button type="button" class="btn btn-xs btn-ghost" data-edit-item="certificate" data-id="${escapeHTML(cert.id)}">Edit</button>
                <button type="button" class="btn btn-xs btn-danger-outline" data-delete-item="certificate" data-id="${escapeHTML(cert.id)}">Delete</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    observeReveals();
  }

  function renderAchievements(state) {
    const container = document.getElementById("achievementsContainer");
    if (!container) return;

    if (state.achievements.length === 0) {
      container.innerHTML = `
        <div class="empty-state-box">
          <span class="mono-label">04 / CHRONOLOGICAL RECORD</span>
          <h3>No achievements recorded yet</h3>
          <p>Document milestones, awards, competitions, or recognitions with dates, descriptions, and optional imagery.</p>
          <button type="button" class="btn btn-primary btn-sm cms-only" data-quick-add="achievement">+ Add Achievement</button>
        </div>
      `;
      return;
    }

    const sorted = [...state.achievements].sort((a, b) => {
      const da = a.date || "";
      const db = b.date || "";
      return db.localeCompare(da);
    });

    container.innerHTML = sorted
      .map((item, idx) => {
        const hasImage = Boolean(item.image);
        return `
          <article class="timeline-row reveal-item">
            <div class="timeline-date-col">
              <span class="mono-label">ENTRY ${padCount(idx + 1)}</span>
              <time class="timeline-date">${escapeHTML(formatDateDisplay(item.date))}</time>
            </div>
            <div class="timeline-content-col">
              <div>
                <h3 class="timeline-title">${escapeHTML(item.title)}</h3>
                <p class="timeline-desc">${escapeHTML(item.description)}</p>
                <div class="timeline-actions cms-only">
                  <button type="button" class="btn btn-xs btn-ghost" data-edit-item="achievement" data-id="${escapeHTML(item.id)}">Edit</button>
                  <button type="button" class="btn btn-xs btn-danger-outline" data-delete-item="achievement" data-id="${escapeHTML(item.id)}">Delete</button>
                </div>
              </div>
              ${
                hasImage
                  ? `<button type="button" class="timeline-thumb-btn" data-lightbox-type="achievement" data-id="${escapeHTML(item.id)}" aria-label="Preview image for ${escapeHTML(item.title)}">
                      <img src="${item.image}" alt="${escapeHTML(item.title)}">
                    </button>`
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");

    observeReveals();
  }

  function renderProjects(state) {
    const container = document.getElementById("projectsContainer");
    if (!container) return;

    if (state.projects.length === 0) {
      container.innerHTML = `
        <div class="empty-state-box">
          <span class="mono-label">05 / SELECTED WORKS</span>
          <h3>No projects published yet</h3>
          <p>Add projects with a title, description, technologies used, project image, and optional GitHub or Live Demo links.</p>
          <button type="button" class="btn btn-primary btn-sm cms-only" data-quick-add="project">+ Add Project</button>
        </div>
      `;
      return;
    }

    container.innerHTML = state.projects
      .map((proj, index) => {
        const hasImage = Boolean(proj.image);
        const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
        return `
          <article class="project-row reveal-item">
            <div>
              ${
                hasImage
                  ? `<button type="button" class="project-media-btn" data-lightbox-type="project" data-id="${escapeHTML(proj.id)}" aria-label="Preview ${escapeHTML(proj.title)} image">
                      <img src="${proj.image}" alt="${escapeHTML(proj.title)} screenshot">
                      <span class="thumb-overlay-label">Expand View</span>
                    </button>`
                  : `<div class="project-media-btn">
                      <div class="certificate-no-img">PROJECT PREVIEW NOT SET</div>
                    </div>`
              }
            </div>

            <div class="project-info">
              <div>
                <div class="project-header-meta">
                  <span class="project-num">PROJECT / ${padCount(index + 1)}</span>
                  <div class="cms-only" style="display:flex; gap:0.4rem;">
                    <button type="button" class="btn btn-xs btn-ghost" data-edit-item="project" data-id="${escapeHTML(proj.id)}">Edit</button>
                    <button type="button" class="btn btn-xs btn-danger-outline" data-delete-item="project" data-id="${escapeHTML(proj.id)}">Delete</button>
                  </div>
                </div>
                <h3 class="project-title">${escapeHTML(proj.title)}</h3>
                <p class="project-desc">${escapeHTML(proj.description)}</p>
              </div>

              ${
                techs.length > 0
                  ? `<ul class="tech-tag-list">${techs
                      .map((t) => `<li class="tech-tag">${escapeHTML(t)}</li>`)
                      .join("")}</ul>`
                  : ""
              }

              <div class="project-footer">
                <div class="project-links">
                  ${
                    proj.githubUrl
                      ? `<a href="${escapeHTML(proj.githubUrl)}" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">GitHub Repo &nearr;</a>`
                      : ""
                  }
                  ${
                    proj.demoUrl
                      ? `<a href="${escapeHTML(proj.demoUrl)}" class="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer">Live Demo &nearr;</a>`
                      : ""
                  }
                  ${
                    !proj.githubUrl && !proj.demoUrl
                      ? `<span class="mono-label">NO EXTERNAL LINKS ATTACHED</span>`
                      : ""
                  }
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    observeReveals();
  }

  function renderContact(state) {
    const { contact } = state;
    const headlineEl = document.getElementById("contactHeadline");
    const emailWrap = document.getElementById("contactEmailWrap");
    const socialsList = document.getElementById("socialLinksList");

    if (headlineEl) {
      headlineEl.textContent = contact.headline || "";
    }

    if (emailWrap) {
      if (contact.email) {
        emailWrap.innerHTML = `<a href="mailto:${escapeHTML(contact.email)}">${escapeHTML(contact.email)}</a>`;
      } else {
        emailWrap.innerHTML = `<span class="is-placeholder">Email address not set — click "Edit Contact Info" to add yours.</span>`;
      }
    }

    if (socialsList) {
      const socials = Array.isArray(contact.socials) ? contact.socials : [];
      if (socials.length === 0) {
        socialsList.innerHTML = `
          <li class="social-link-row" style="padding: 0.85rem 0; color: var(--text-muted); font-size: 0.9rem;">
            No social links added yet. Add GitHub, LinkedIn, or other profiles in Contact Settings.
          </li>
        `;
      } else {
        socialsList.innerHTML = socials
          .map((s) => {
            const iconPath = getSocialIcon(s.label);
            const iconMarkup = iconPath
              ? `<span class="social-link-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor" focusable="false"><path d="${iconPath}"/></svg></span>`
              : "";
            return `
            <li class="social-link-row">
              <a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">
                <span class="social-link-main">${iconMarkup}<span>${escapeHTML(s.label)}</span></span>
                <span class="mono-label">&nearr;</span>
              </a>
            </li>
          `;
          })
          .join("");
      }
    }
  }

  function renderHeroSocials(state) {
    const container = document.getElementById("heroSocials");
    if (!container) return;

    const socials = Array.isArray(state.contact && state.contact.socials) ? state.contact.socials : [];
    const items = socials
      .map((s) => {
        const iconPath = getSocialIcon(s.label);
        if (!iconPath) return "";
        const label = escapeHTML(s.label);
        return `<li><a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${iconPath}"/></svg></a></li>`;
      })
      .join("");

    container.innerHTML = items;
    container.hidden = items === "";
  }

  function renderResume(state) {
    const container = document.getElementById("resumeSheet");
    if (!container) return;

    const profile = state.profile || {};
    const about = state.about || {};
    const contact = state.contact || {};
    const skills = Array.isArray(state.skills) ? state.skills : [];
    const certificates = Array.isArray(state.certificates) ? state.certificates : [];
    const achievements = Array.isArray(state.achievements) ? state.achievements : [];
    const projects = Array.isArray(state.projects) ? state.projects : [];
    const socials = Array.isArray(contact.socials) ? contact.socials : [];

    const totalEntries = skills.length + certificates.length + achievements.length + projects.length;
    const hasIntro = Boolean(String(about.intro || "").trim());

    if (!hasIntro && totalEntries === 0) {
      container.innerHTML = `
        <div class="empty-state-box">
          <span class="mono-label">06 / CURRICULUM VITAE</span>
          <h3>Your resume is not composed yet</h3>
          <p>This sheet assembles itself from your About Me summary, Skills, Certificates, Achievements, and Projects. Add at least one entry and it builds automatically.</p>
        </div>
      `;
      return;
    }

    const contactLines = [];
    if (contact.email) {
      contactLines.push(`<li><a href="mailto:${escapeHTML(contact.email)}">${escapeHTML(contact.email)}</a></li>`);
    }
    if (profile.location) {
      contactLines.push(`<li>${escapeHTML(profile.location)}</li>`);
    }
    socials.forEach((s) => {
      if (s.url) {
        contactLines.push(`<li><a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.label)}</a></li>`);
      }
    });

    const headHtml = `
      <header class="resume-head">
        <div>
          <span class="mono-label">CURRICULUM VITAE</span>
          <h3 class="resume-name">${escapeHTML(profile.name || "Carl Alcantara")}</h3>
          ${profile.availability ? `<p class="resume-role">${escapeHTML(profile.availability)}</p>` : ""}
        </div>
        ${contactLines.length ? `<ul class="resume-contact-list">${contactLines.join("")}</ul>` : ""}
      </header>
    `;

    const block = (label, bodyHtml) => `
      <section class="resume-block">
        <p class="mono-label resume-block-title">${label}</p>
        <div class="resume-block-body">${bodyHtml}</div>
      </section>
    `;

    const blocks = [];

    if (hasIntro) {
      blocks.push(block("PROFILE", `<p class="resume-line">${escapeHTML(about.intro)}</p>`));
    }

    if (skills.length > 0) {
      const categories = [...new Set(skills.map((s) => s.category).filter(Boolean))];
      const rows = categories
        .map((category) => {
          const names = skills
            .filter((s) => s.category === category)
            .map((s) => s.name)
            .filter(Boolean);
          if (names.length === 0) return "";
          return `
            <div class="resume-skill-row">
              <p class="resume-skill-cat">${escapeHTML(category)}</p>
              <p class="resume-skill-names">${names.map((n) => escapeHTML(n)).join(" &middot; ")}</p>
            </div>
          `;
        })
        .join("");
      if (rows) blocks.push(block("CORE SKILLS", rows));
    }

    if (certificates.length > 0) {
      const rows = [...certificates]
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .map(
          (cert) => `
            <article class="resume-entry">
              <div class="resume-entry-head">
                <h4 class="resume-entry-title">${escapeHTML(cert.title)}</h4>
                <span class="resume-entry-date">${escapeHTML(formatDateDisplay(cert.date))}</span>
              </div>
              ${cert.issuer ? `<p class="resume-entry-sub">${escapeHTML(cert.issuer)}</p>` : ""}
            </article>
          `
        )
        .join("");
      blocks.push(block("CERTIFICATIONS", rows));
    }

    if (achievements.length > 0) {
      const rows = [...achievements]
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .map(
          (item) => `
            <article class="resume-entry">
              <div class="resume-entry-head">
                <h4 class="resume-entry-title">${escapeHTML(item.title)}</h4>
                <span class="resume-entry-date">${escapeHTML(formatDateDisplay(item.date))}</span>
              </div>
              ${item.description ? `<p class="resume-entry-desc">${escapeHTML(item.description)}</p>` : ""}
            </article>
          `
        )
        .join("");
      blocks.push(block("ACHIEVEMENTS", rows));
    }

    if (projects.length > 0) {
      const rows = projects
        .map((proj) => {
          const techs = Array.isArray(proj.technologies) ? proj.technologies.filter(Boolean) : [];
          const links = [];
          if (proj.githubUrl) {
            links.push(`<a href="${escapeHTML(proj.githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub &nearr;</a>`);
          }
          if (proj.demoUrl) {
            links.push(`<a href="${escapeHTML(proj.demoUrl)}" target="_blank" rel="noopener noreferrer">Live Demo &nearr;</a>`);
          }
          return `
            <article class="resume-entry">
              <div class="resume-entry-head">
                <h4 class="resume-entry-title">${escapeHTML(proj.title)}</h4>
              </div>
              ${proj.description ? `<p class="resume-entry-desc">${escapeHTML(proj.description)}</p>` : ""}
              ${
                techs.length > 0
                  ? `<ul class="resume-tag-list">${techs.map((t) => `<li>${escapeHTML(t)}</li>`).join("")}</ul>`
                  : ""
              }
              ${links.length > 0 ? `<div class="resume-links">${links.join("")}</div>` : ""}
            </article>
          `;
        })
        .join("");
      blocks.push(block("PROJECTS", rows));
    }

    container.innerHTML = headHtml + blocks.join("");
  }

  function renderAll(state, activeSkillCategory = "All") {
    renderProfileAndAbout(state);
    renderMetrics(state);
    renderSkills(state, activeSkillCategory);
    renderCertificates(state);
    renderAchievements(state);
    renderProjects(state);
    renderResume(state);
    renderContact(state);
    renderHeroSocials(state);
  }

  ns.Render = {
    renderAll,
    renderProfileAndAbout,
    renderMetrics,
    renderSkills,
    renderCertificates,
    renderAchievements,
    renderProjects,
    renderResume,
    renderContact,
    renderHeroSocials
  };
})(window.CarlPortfolio);
