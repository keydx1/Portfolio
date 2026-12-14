/* ==========================================================================
   CONTENT MANAGEMENT SYSTEM (CRUD, MODALS, IMAGE PREVIEW, STUDIO DRAWER)
   ========================================================================== */

(function (ns) {
  const { CONFIG, Store, Utils, Render } = ns;
  const {
    escapeHTML,
    uid,
    formatBytes,
    formatDateDisplay,
    isValidEmail,
    normalizeSafeUrl,
    readFileAsDataURL,
    showToast
  } = Utils;

  let appRef = null;

  /* ------------------------------------------------------------------------
     CONFIRMATION MODAL (Promise-based)
     ------------------------------------------------------------------------ */
  let confirmResolve = null;

  function closeConfirm(result = false) {
    const backdrop = document.getElementById("confirmBackdrop");
    if (backdrop) backdrop.hidden = true;
    if (confirmResolve) {
      const resolve = confirmResolve;
      confirmResolve = null;
      resolve(result);
    }
  }

  function requestConfirm({ title = "Confirm Deletion", message, confirmLabel = "Delete" }) {
    const backdrop = document.getElementById("confirmBackdrop");
    const titleEl = document.getElementById("confirmTitle");
    const msgEl = document.getElementById("confirmMessage");
    const proceedBtn = document.getElementById("confirmProceedBtn");

    if (!backdrop || !titleEl || !msgEl || !proceedBtn) {
      return Promise.resolve(false);
    }

    titleEl.textContent = title;
    msgEl.textContent = message;
    proceedBtn.textContent = confirmLabel;
    backdrop.hidden = false;
    proceedBtn.focus();

    return new Promise((resolve) => {
      confirmResolve = resolve;
    });
  }

  /* ------------------------------------------------------------------------
     LIGHTBOX PREVIEW MODAL
     ------------------------------------------------------------------------ */
  function openLightbox({ title, meta, caption, imageSrc }) {
    const backdrop = document.getElementById("lightboxBackdrop");
    const titleEl = document.getElementById("lightboxTitle");
    const metaEl = document.getElementById("lightboxMeta");
    const imgEl = document.getElementById("lightboxImg");
    const captionEl = document.getElementById("lightboxCaption");

    if (!backdrop || !imgEl) return;

    titleEl.textContent = title || "Image Preview";
    metaEl.textContent = meta || "PREVIEW";
    imgEl.src = imageSrc;
    imgEl.hidden = false;
    imgEl.alt = title || "Preview image";
    captionEl.textContent = caption || "";
    captionEl.hidden = !caption;
    backdrop.hidden = false;
  }

  function closeLightbox() {
    const backdrop = document.getElementById("lightboxBackdrop");
    const imgEl = document.getElementById("lightboxImg");
    if (backdrop) backdrop.hidden = true;
    if (imgEl) {
      imgEl.hidden = true;
      imgEl.removeAttribute("src");
    }
  }

  /* ------------------------------------------------------------------------
     CRUD MODAL HELPERS
     ------------------------------------------------------------------------ */
  function openCrudModal({ kicker, title, bodyHTML, onMount }) {
    const backdrop = document.getElementById("crudModalBackdrop");
    const kickerEl = document.getElementById("crudModalKicker");
    const titleEl = document.getElementById("crudModalTitle");
    const bodyEl = document.getElementById("crudModalBody");

    if (!backdrop || !bodyEl) return;

    kickerEl.textContent = kicker || "MANAGE";
    titleEl.textContent = title || "Edit";
    bodyEl.innerHTML = bodyHTML;
    backdrop.hidden = false;

    if (typeof onMount === "function") {
      onMount(bodyEl);
    }
  }

  function closeCrudModal() {
    const backdrop = document.getElementById("crudModalBackdrop");
    const bodyEl = document.getElementById("crudModalBody");
    if (backdrop) backdrop.hidden = true;
    if (bodyEl) bodyEl.innerHTML = "";
  }

  /* ------------------------------------------------------------------------
     REUSABLE IMAGE UPLOADER WITH VALIDATION & LIVE PREVIEW BEFORE SAVING
     ------------------------------------------------------------------------ */
  function createImageUploaderMarkup(initialImage = "", label = "Image Upload") {
    const hasImg = Boolean(initialImage);
    return `
      <div class="field-group" data-image-uploader>
        <label>${escapeHTML(label)}</label>
        <div class="upload-box">
          <div class="upload-preview-frame" data-preview-frame>
            ${
              hasImg
                ? `<img src="${initialImage}" alt="Image preview">`
                : `<div class="upload-preview-empty">No image selected.<br>Accepted: JPG, PNG, WEBP, GIF (max 5 MB)</div>`
            }
          </div>
          <div class="upload-controls-row">
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                Choose Image
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="file-input-hidden" data-file-input>
              </label>
              <button type="button" class="btn btn-ghost btn-xs" data-clear-image ${hasImg ? "" : "hidden"}>Remove Image</button>
            </div>
            <span class="mono-label" data-file-meta>${hasImg ? "READY TO SAVE" : "NO FILE"}</span>
          </div>
        </div>
        <span class="field-error" data-upload-error></span>
      </div>
    `;
  }

  function wireImageUploader(container, initialImage = "") {
    let currentImage = initialImage || "";
    const root = container.querySelector("[data-image-uploader]");
    if (!root) return { getImage: () => currentImage };

    const fileInput = root.querySelector("[data-file-input]");
    const previewFrame = root.querySelector("[data-preview-frame]");
    const clearBtn = root.querySelector("[data-clear-image]");
    const fileMeta = root.querySelector("[data-file-meta]");
    const errEl = root.querySelector("[data-upload-error]");

    function renderPreview(src, metaText) {
      if (src) {
        previewFrame.innerHTML = `<img src="${src}" alt="Selected image preview">`;
        clearBtn.hidden = false;
        fileMeta.textContent = metaText || "PREVIEW READY";
      } else {
        previewFrame.innerHTML = `<div class="upload-preview-empty">No image selected.<br>Accepted: JPG, PNG, WEBP, GIF (max 5 MB)</div>`;
        clearBtn.hidden = true;
        fileMeta.textContent = "NO FILE";
      }
    }

    fileInput.addEventListener("change", async (e) => {
      errEl.textContent = "";
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      try {
        const result = await readFileAsDataURL(file);
        currentImage = result.dataUrl;
        renderPreview(currentImage, `${result.name} (${formatBytes(result.size)})`);
      } catch (err) {
        errEl.textContent = err.message;
        showToast(err.message, "error", "Upload Rejected");
        fileInput.value = "";
      }
    });

    clearBtn.addEventListener("click", () => {
      currentImage = "";
      fileInput.value = "";
      errEl.textContent = "";
      renderPreview("", "");
    });

    return {
      getImage: () => currentImage
    };
  }

  /* ------------------------------------------------------------------------
     PERSISTENCE HELPER
     ------------------------------------------------------------------------ */
  async function commitState(mutatorFn, successMessage) {
    try {
      const nextState = structuredClone(appRef.getState());
      mutatorFn(nextState);
      const saved = await Store.save(nextState);
      appRef.setState(saved);
      Render.renderAll(saved, appRef.getActiveSkillCategory());
      const studioDrawer = document.getElementById("studioDrawer");
      if (studioDrawer && !studioDrawer.hidden) {
        renderStudioTabContent();
      }
      if (successMessage) {
        showToast(successMessage, "success");
      }
      return true;
    } catch (err) {
      showToast(err.message || "Failed to save changes.", "error", "Save Error");
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     SECTION MODALS: PROFILE PHOTO, HERO PROFILE, ABOUT, CONTACT
     ------------------------------------------------------------------------ */
  function openProfilePhotoModal() {
    const state = appRef.getState();
    openCrudModal({
      kicker: "PORTRAIT",
      title: "Upload or Change Profile Picture",
      bodyHTML: `
        <form id="profilePhotoForm" class="editorial-form">
          ${createImageUploaderMarkup(state.profile.photo, "Profile Portrait (JPG, PNG, WEBP, GIF — max 5 MB)")}
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">Save Profile Picture</button>
          </div>
        </form>
      `,
      onMount(body) {
        const uploader = wireImageUploader(body, state.profile.photo);
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#profilePhotoForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const newPhoto = uploader.getImage();
          const ok = await commitState(
            (draft) => {
              draft.profile.photo = newPhoto;
            },
            newPhoto ? "Profile picture updated." : "Profile picture removed."
          );
          if (ok) closeCrudModal();
        });
      }
    });
  }

  async function handleRemoveProfilePhoto() {
    const confirmed = await requestConfirm({
      title: "Remove Profile Picture",
      message: "Remove your uploaded profile picture and revert to the minimalist placeholder?",
      confirmLabel: "Remove Photo"
    });
    if (!confirmed) return;
    await commitState((draft) => {
      draft.profile.photo = "";
    }, "Profile picture removed.");
  }

  function openEditProfileModal() {
    const { profile } = appRef.getState();
    openCrudModal({
      kicker: "00 / HERO & IDENTITY",
      title: "Edit Personal Details",
      bodyHTML: `
        <form id="editProfileForm" class="editorial-form">
          <div class="form-row-2">
            <div class="field-group">
              <label for="profName">Full Name *</label>
              <input type="text" id="profName" value="${escapeHTML(profile.name)}" required maxlength="80">
            </div>
            <div class="field-group">
              <label for="profAvailability">Status Badge</label>
              <input type="text" id="profAvailability" value="${escapeHTML(profile.availability)}" placeholder="e.g. Available for Opportunities" maxlength="80">
            </div>
          </div>
          <div class="field-group">
            <label for="profLocation">Location</label>
            <input type="text" id="profLocation" value="${escapeHTML(profile.location)}" placeholder="City, Country" maxlength="80">
          </div>
          <div class="field-group">
            <label for="profTagline">Hero Tagline / Introduction *</label>
            <textarea id="profTagline" rows="3" required maxlength="320">${escapeHTML(profile.tagline)}</textarea>
          </div>
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">Save Details</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#editProfileForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const name = body.querySelector("#profName").value.trim();
          const tagline = body.querySelector("#profTagline").value.trim();
          const availability = body.querySelector("#profAvailability").value.trim();
          const location = body.querySelector("#profLocation").value.trim();

          if (!name || !tagline) {
            showToast("Name and tagline are required.", "error", "Validation Error");
            return;
          }

          const ok = await commitState((draft) => {
            draft.profile.name = name;
            draft.profile.tagline = tagline;
            draft.profile.availability = availability || "Available";
            draft.profile.location = location || "Aplaya, Bongabong, Oriental Mindoro";
          }, "Hero details updated.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  function openEditAboutModal() {
    const { about } = appRef.getState();
    openCrudModal({
      kicker: "01 / PERSONAL DOSSIER",
      title: "Edit About Me",
      bodyHTML: `
        <form id="editAboutForm" class="editorial-form">
          <div class="field-group">
            <label for="abIntro">Personal Introduction *</label>
            <textarea id="abIntro" rows="4" required maxlength="1500">${escapeHTML(about.intro)}</textarea>
          </div>
          <div class="field-group">
            <label for="abBackground">Background</label>
            <textarea id="abBackground" rows="3" maxlength="1000">${escapeHTML(about.background)}</textarea>
          </div>
          <div class="field-group">
            <label for="abInterests">Interests</label>
            <textarea id="abInterests" rows="3" maxlength="1000">${escapeHTML(about.interests)}</textarea>
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="abGoals">Goals</label>
              <textarea id="abGoals" rows="3" maxlength="1000">${escapeHTML(about.goals)}</textarea>
            </div>
            <div class="field-group">
              <label for="abObjectives">Professional Objectives</label>
              <textarea id="abObjectives" rows="3" maxlength="1000">${escapeHTML(about.objectives)}</textarea>
            </div>
          </div>
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">Save About Section</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#editAboutForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const intro = body.querySelector("#abIntro").value.trim();
          if (!intro) {
            showToast("Personal introduction cannot be empty.", "error", "Validation Error");
            return;
          }
          const ok = await commitState((draft) => {
            draft.about.intro = intro;
            draft.about.background = body.querySelector("#abBackground").value.trim();
            draft.about.interests = body.querySelector("#abInterests").value.trim();
            draft.about.goals = body.querySelector("#abGoals").value.trim();
            draft.about.objectives = body.querySelector("#abObjectives").value.trim();
          }, "About Me section updated.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     SKILLS CRUD
     ------------------------------------------------------------------------ */
  function openSkillModal(existingId = null, defaultCategory = "Technical Skills") {
    const state = appRef.getState();
    const existing = existingId ? state.skills.find((s) => s.id === existingId) : null;
    const initialCat = existing ? existing.category : defaultCategory;
    const initialLevel =
      existing && existing.proficiency !== null && existing.proficiency !== undefined
        ? existing.proficiency
        : "";

    openCrudModal({
      kicker: "03 / SKILLS",
      title: existing ? "Edit Skill" : "Add New Skill",
      bodyHTML: `
        <form id="skillForm" class="editorial-form">
          <div class="field-group">
            <label for="skillNameInput">Skill Name *</label>
            <input type="text" id="skillNameInput" value="${escapeHTML(existing?.name || "")}" placeholder="e.g. TypeScript, UI Architecture, Problem Solving" required maxlength="80">
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="skillCategorySelect">Category *</label>
              <select id="skillCategorySelect" required>
                ${CONFIG.SKILL_CATEGORIES.map(
                  (cat) => `<option value="${escapeHTML(cat)}" ${cat === initialCat ? "selected" : ""}>${escapeHTML(cat)}</option>`
                ).join("")}
              </select>
            </div>
            <div class="field-group">
              <label for="skillLevelInput">Proficiency % (Optional)</label>
              <input type="number" id="skillLevelInput" min="1" max="100" value="${escapeHTML(initialLevel)}" placeholder="Leave blank to omit">
            </div>
          </div>
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? "Save Changes" : "Add Skill"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#skillForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const name = body.querySelector("#skillNameInput").value.trim();
          const category = body.querySelector("#skillCategorySelect").value;
          const rawLevel = body.querySelector("#skillLevelInput").value.trim();

          if (!name) {
            showToast("Please enter a skill name.", "error", "Validation Error");
            return;
          }

          let proficiency = null;
          if (rawLevel !== "") {
            const parsed = Number(rawLevel);
            if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100) {
              showToast("Proficiency must be between 1 and 100, or left blank.", "error", "Validation Error");
              return;
            }
            proficiency = Math.round(parsed);
          }

          const ok = await commitState((draft) => {
            if (existing) {
              const target = draft.skills.find((s) => s.id === existing.id);
              if (target) {
                target.name = name;
                target.category = category;
                target.proficiency = proficiency;
              }
            } else {
              draft.skills.push({
                id: uid("skill"),
                name,
                category,
                proficiency
              });
            }
          }, existing ? "Skill updated." : "Skill added.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  async function deleteSkill(id) {
    const skill = appRef.getState().skills.find((s) => s.id === id);
    if (!skill) return;
    const confirmed = await requestConfirm({
      title: "Delete Skill",
      message: `Are you sure you want to delete "${skill.name}" from ${skill.category}?`
    });
    if (!confirmed) return;
    await commitState((draft) => {
      draft.skills = draft.skills.filter((s) => s.id !== id);
    }, "Skill deleted.");
  }

  /* ------------------------------------------------------------------------
     CERTIFICATES CRUD
     ------------------------------------------------------------------------ */
  function openCertificateModal(existingId = null) {
    const state = appRef.getState();
    const existing = existingId ? state.certificates.find((c) => c.id === existingId) : null;

    openCrudModal({
      kicker: "04 / CERTIFICATES",
      title: existing ? "Edit Certificate" : "Add Certificate",
      bodyHTML: `
        <form id="certificateForm" class="editorial-form">
          <div class="field-group">
            <label for="certTitleInput">Certificate Title *</label>
            <input type="text" id="certTitleInput" value="${escapeHTML(existing?.title || "")}" placeholder="e.g. Responsive Web Design Certification" required maxlength="140">
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="certIssuerInput">Issuing Organization *</label>
              <input type="text" id="certIssuerInput" value="${escapeHTML(existing?.issuer || "")}" placeholder="e.g. Organization / Institution" required maxlength="120">
            </div>
            <div class="field-group">
              <label for="certDateInput">Date Received *</label>
              <input type="month" id="certDateInput" value="${escapeHTML(existing?.date || "")}" required>
            </div>
          </div>
          ${createImageUploaderMarkup(existing?.image || "", "Certificate Image (Preview shown before saving)")}
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? "Save Changes" : "Add Certificate"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const uploader = wireImageUploader(body, existing?.image || "");
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#certificateForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const title = body.querySelector("#certTitleInput").value.trim();
          const issuer = body.querySelector("#certIssuerInput").value.trim();
          const date = body.querySelector("#certDateInput").value.trim();
          const image = uploader.getImage();

          if (!title || !issuer || !date) {
            showToast("Title, issuing organization, and date are required.", "error", "Validation Error");
            return;
          }

          const ok = await commitState((draft) => {
            if (existing) {
              const target = draft.certificates.find((c) => c.id === existing.id);
              if (target) {
                target.title = title;
                target.issuer = issuer;
                target.date = date;
                target.image = image;
              }
            } else {
              draft.certificates.unshift({
                id: uid("cert"),
                title,
                issuer,
                date,
                image
              });
            }
          }, existing ? "Certificate updated." : "Certificate added.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  async function deleteCertificate(id) {
    const cert = appRef.getState().certificates.find((c) => c.id === id);
    if (!cert) return;
    const confirmed = await requestConfirm({
      title: "Delete Certificate",
      message: `Are you sure you want to delete the certificate "${cert.title}"?`
    });
    if (!confirmed) return;
    await commitState((draft) => {
      draft.certificates = draft.certificates.filter((c) => c.id !== id);
    }, "Certificate deleted.");
  }

  /* ------------------------------------------------------------------------
     ACHIEVEMENTS CRUD
     ------------------------------------------------------------------------ */
  function openAchievementModal(existingId = null) {
    const state = appRef.getState();
    const existing = existingId ? state.achievements.find((a) => a.id === existingId) : null;

    openCrudModal({
      kicker: "05 / ACHIEVEMENTS",
      title: existing ? "Edit Achievement" : "Add Achievement",
      bodyHTML: `
        <form id="achievementForm" class="editorial-form">
          <div class="form-row-2">
            <div class="field-group">
              <label for="achTitleInput">Achievement Title *</label>
              <input type="text" id="achTitleInput" value="${escapeHTML(existing?.title || "")}" placeholder="e.g. Dean's List / Hackathon Finalist" required maxlength="140">
            </div>
            <div class="field-group">
              <label for="achDateInput">Date *</label>
              <input type="month" id="achDateInput" value="${escapeHTML(existing?.date || "")}" required>
            </div>
          </div>
          <div class="field-group">
            <label for="achDescInput">Description *</label>
            <textarea id="achDescInput" rows="4" placeholder="Describe the significance, context, or outcome..." required maxlength="1200">${escapeHTML(existing?.description || "")}</textarea>
          </div>
          ${createImageUploaderMarkup(existing?.image || "", "Optional Image")}
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? "Save Changes" : "Add Achievement"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const uploader = wireImageUploader(body, existing?.image || "");
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#achievementForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const title = body.querySelector("#achTitleInput").value.trim();
          const date = body.querySelector("#achDateInput").value.trim();
          const description = body.querySelector("#achDescInput").value.trim();
          const image = uploader.getImage();

          if (!title || !date || !description) {
            showToast("Title, date, and description are required.", "error", "Validation Error");
            return;
          }

          const ok = await commitState((draft) => {
            if (existing) {
              const target = draft.achievements.find((a) => a.id === existing.id);
              if (target) {
                target.title = title;
                target.date = date;
                target.description = description;
                target.image = image;
              }
            } else {
              draft.achievements.unshift({
                id: uid("ach"),
                title,
                date,
                description,
                image
              });
            }
          }, existing ? "Achievement updated." : "Achievement added.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  async function deleteAchievement(id) {
    const item = appRef.getState().achievements.find((a) => a.id === id);
    if (!item) return;
    const confirmed = await requestConfirm({
      title: "Delete Achievement",
      message: `Are you sure you want to delete "${item.title}"?`
    });
    if (!confirmed) return;
    await commitState((draft) => {
      draft.achievements = draft.achievements.filter((a) => a.id !== id);
    }, "Achievement deleted.");
  }

  /* ------------------------------------------------------------------------
     PROJECTS CRUD
     ------------------------------------------------------------------------ */
  function openProjectModal(existingId = null) {
    const state = appRef.getState();
    const existing = existingId ? state.projects.find((p) => p.id === existingId) : null;
    const techString = existing && Array.isArray(existing.technologies) ? existing.technologies.join(", ") : "";

    openCrudModal({
      kicker: "06 / PROJECTS",
      title: existing ? "Edit Project" : "Add Project",
      bodyHTML: `
        <form id="projectForm" class="editorial-form">
          <div class="field-group">
            <label for="projTitleInput">Project Title *</label>
            <input type="text" id="projTitleInput" value="${escapeHTML(existing?.title || "")}" placeholder="e.g. Minimalist Task Engine" required maxlength="140">
          </div>
          <div class="field-group">
            <label for="projDescInput">Project Description *</label>
            <textarea id="projDescInput" rows="4" placeholder="Explain the problem solved, architecture, and key features..." required maxlength="1600">${escapeHTML(existing?.description || "")}</textarea>
          </div>
          <div class="field-group">
            <label for="projTechInput">Technologies Used (comma-separated)</label>
            <input type="text" id="projTechInput" value="${escapeHTML(techString)}" placeholder="e.g. HTML, CSS, JavaScript, Node.js">
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="projGithubInput">GitHub Repository URL (Optional)</label>
              <input type="url" id="projGithubInput" value="${escapeHTML(existing?.githubUrl || "")}" placeholder="https://github.com/username/repo">
            </div>
            <div class="field-group">
              <label for="projDemoInput">Live Demo URL (Optional)</label>
              <input type="url" id="projDemoInput" value="${escapeHTML(existing?.demoUrl || "")}" placeholder="https://example.com">
            </div>
          </div>
          ${createImageUploaderMarkup(existing?.image || "", "Project Cover Image")}
          <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? "Save Changes" : "Add Project"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const uploader = wireImageUploader(body, existing?.image || "");
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeCrudModal);
        body.querySelector("#projectForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const title = body.querySelector("#projTitleInput").value.trim();
          const description = body.querySelector("#projDescInput").value.trim();
          const techRaw = body.querySelector("#projTechInput").value;
          const rawGithub = body.querySelector("#projGithubInput").value.trim();
          const rawDemo = body.querySelector("#projDemoInput").value.trim();
          const image = uploader.getImage();

          if (!title || !description) {
            showToast("Project title and description are required.", "error", "Validation Error");
            return;
          }

          const githubUrl = rawGithub ? normalizeSafeUrl(rawGithub) : "";
          const demoUrl = rawDemo ? normalizeSafeUrl(rawDemo) : "";
          if (rawGithub && !githubUrl) {
            showToast("GitHub URL must be a valid http(s) address.", "error", "Invalid URL");
            return;
          }
          if (rawDemo && !demoUrl) {
            showToast("Live Demo URL must be a valid http(s) address.", "error", "Invalid URL");
            return;
          }

          const technologies = techRaw
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);

          const ok = await commitState((draft) => {
            if (existing) {
              const target = draft.projects.find((p) => p.id === existing.id);
              if (target) {
                target.title = title;
                target.description = description;
                target.technologies = technologies;
                target.githubUrl = githubUrl;
                target.demoUrl = demoUrl;
                target.image = image;
              }
            } else {
              draft.projects.unshift({
                id: uid("proj"),
                title,
                description,
                technologies,
                githubUrl,
                demoUrl,
                image
              });
            }
          }, existing ? "Project updated." : "Project added.");
          if (ok) closeCrudModal();
        });
      }
    });
  }

  async function deleteProject(id) {
    const proj = appRef.getState().projects.find((p) => p.id === id);
    if (!proj) return;
    const confirmed = await requestConfirm({
      title: "Delete Project",
      message: `Are you sure you want to delete the project "${proj.title}"?`
    });
    if (!confirmed) return;
    await commitState((draft) => {
      draft.projects = draft.projects.filter((p) => p.id !== id);
    }, "Project deleted.");
  }

  /* ------------------------------------------------------------------------
     CONTACT & SOCIAL LINKS EDITOR
     ------------------------------------------------------------------------ */
  function buildContactEditorMarkup(contact) {
    const socials = Array.isArray(contact.socials) ? contact.socials : [];
    const socialRows = socials
      .map(
        (s) => `
      <div class="form-row-2 social-edit-row" style="align-items:end; border:1px solid var(--color-light-grey); padding:0.75rem;">
        <div class="field-group">
          <label>Platform Label</label>
          <input type="text" data-social-label value="${escapeHTML(s.label)}" placeholder="e.g. GitHub, LinkedIn" maxlength="40">
        </div>
        <div class="field-group">
          <label>Profile URL</label>
          <div style="display:flex; gap:0.4rem;">
            <input type="url" data-social-url value="${escapeHTML(s.url)}" placeholder="https://...">
            <button type="button" class="btn btn-xs btn-danger-outline" data-remove-social-row>Remove</button>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    return `
      <form id="contactSettingsForm" class="editorial-form">
        <div class="field-group">
          <label for="contactEmailInput">Your Email Address</label>
          <input type="email" id="contactEmailInput" value="${escapeHTML(contact.email || "")}" placeholder="carl@example.com">
        </div>
        <div class="field-group">
          <label for="contactHeadlineInput">Contact Section Intro</label>
          <textarea id="contactHeadlineInput" rows="3" maxlength="500">${escapeHTML(contact.headline || "")}</textarea>
        </div>
        <div class="field-group">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <label>Social Media &amp; External Links</label>
            <button type="button" class="btn btn-xs btn-secondary" id="addSocialRowBtn">+ Add Link</button>
          </div>
          <div id="socialRowsContainer" style="display:flex; flex-direction:column; gap:0.65rem; margin-top:0.4rem;">
            ${socialRows}
          </div>
        </div>
        <div class="modal-footer-actions">
          <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
          <button type="submit" class="btn btn-primary">Save Contact Info</button>
        </div>
      </form>
    `;
  }

  function wireContactEditor(container, isModal = true) {
    const rowsContainer = container.querySelector("#socialRowsContainer");
    const addBtn = container.querySelector("#addSocialRowBtn");
    const cancelBtn = container.querySelector("[data-modal-cancel]");

    if (cancelBtn) {
      if (isModal) {
        cancelBtn.addEventListener("click", closeCrudModal);
      } else {
        cancelBtn.hidden = true;
      }
    }

    addBtn.addEventListener("click", () => {
      const div = document.createElement("div");
      div.className = "form-row-2 social-edit-row";
      div.style.cssText = "align-items:end; border:1px solid var(--color-light-grey); padding:0.75rem;";
      div.innerHTML = `
        <div class="field-group">
          <label>Platform Label</label>
          <input type="text" data-social-label placeholder="e.g. GitHub, LinkedIn" maxlength="40">
        </div>
        <div class="field-group">
          <label>Profile URL</label>
          <div style="display:flex; gap:0.4rem;">
            <input type="url" data-social-url placeholder="https://...">
            <button type="button" class="btn btn-xs btn-danger-outline" data-remove-social-row>Remove</button>
          </div>
        </div>
      `;
      rowsContainer.appendChild(div);
    });

    rowsContainer.addEventListener("click", (e) => {
      const rem = e.target.closest("[data-remove-social-row]");
      if (rem) {
        rem.closest(".social-edit-row").remove();
      }
    });

    container.querySelector("#contactSettingsForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = container.querySelector("#contactEmailInput").value.trim();
      const headline = container.querySelector("#contactHeadlineInput").value.trim();

      if (email && !isValidEmail(email)) {
        showToast("Please enter a valid email address or leave it empty.", "error", "Validation Error");
        return;
      }

      const socials = [];
      const rows = rowsContainer.querySelectorAll(".social-edit-row");
      for (const row of rows) {
        const label = row.querySelector("[data-social-label]").value.trim();
        const rawUrl = row.querySelector("[data-social-url]").value.trim();
        if (!label && !rawUrl) continue;
        if (!label || !rawUrl) {
          showToast("Each social link needs both a platform label and a URL.", "error", "Validation Error");
          return;
        }
        const safeUrl = normalizeSafeUrl(rawUrl);
        if (!safeUrl) {
          showToast(`Invalid URL for "${label}".`, "error", "Invalid URL");
          return;
        }
        socials.push({ id: uid("soc"), label, url: safeUrl });
      }

      const ok = await commitState((draft) => {
        draft.contact.email = email;
        draft.contact.headline = headline;
        draft.contact.socials = socials;
      }, "Contact information updated.");
      if (ok && isModal) closeCrudModal();
    });
  }

  function openEditContactModal() {
    const { contact } = appRef.getState();
    openCrudModal({
      kicker: "07 / CONTACT CHANNELS",
      title: "Edit Contact & Social Links",
      bodyHTML: buildContactEditorMarkup(contact),
      onMount(body) {
        wireContactEditor(body, true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     PORTFOLIO MANAGER STUDIO DRAWER
     ------------------------------------------------------------------------ */
  let activeStudioTab = "resume";

  function openStudioDrawer(initialTab = "profile") {
    activeStudioTab = initialTab;
    const backdrop = document.getElementById("studioBackdrop");
    const drawer = document.getElementById("studioDrawer");
    if (!backdrop || !drawer) return;
    backdrop.hidden = false;
    drawer.hidden = false;
    document.body.classList.add("drawer-lock");
    renderStudioTabContent();
  }

  function closeStudioDrawer() {
    const backdrop = document.getElementById("studioBackdrop");
    const drawer = document.getElementById("studioDrawer");
    if (backdrop) backdrop.hidden = true;
    if (drawer) drawer.hidden = true;
    document.body.classList.remove("drawer-lock");
  }

  function renderStudioTabContent() {
    const body = document.getElementById("studioBody");
    if (!body) return;

    document.querySelectorAll(".studio-tab").forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.studioTab === activeStudioTab);
    });

    const state = appRef.getState();

    if (activeStudioTab === "resume") {
      const current = state.resume;
      const hasResume = Boolean(current && current.dataUrl);

      body.innerHTML = `
        <div class="studio-section-stack">
          <div class="studio-card">
            <span class="mono-label">RESUME FILE</span>
            <h4>Upload Resume</h4>
            <p>Upload your resume as a PDF file (max 5 MB). It appears in the Resume section of the portfolio.</p>
            ${
              hasResume
                ? `<p class="studio-file-name">Current file: <strong>${escapeHTML(current.name || "Resume.pdf")}</strong></p>`
                : `<p class="studio-empty-note">No resume uploaded yet.</p>`
            }
            <div>
              <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                ${hasResume ? "Replace Resume" : "Choose PDF"}
                <input type="file" id="studioResumeInput" class="file-input-hidden" accept="application/pdf,.pdf">
              </label>
            </div>
          </div>
        </div>
      `;

      const input = body.querySelector("#studioResumeInput");
      input.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!file) return;

        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        if (!isPdf) {
          showToast("Please choose a PDF file.", "error", "Invalid File");
          return;
        }
        if (file.size > CONFIG.MAX_IMAGE_SIZE_BYTES) {
          showToast("Resume must be 5 MB or smaller.", "error", "File Too Large");
          return;
        }

        try {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Could not read the selected file."));
            reader.readAsDataURL(file);
          });

          await commitState((draft) => {
            draft.resume = { name: file.name, type: file.type || "application/pdf", dataUrl };
          }, "Resume uploaded.");
        } catch (err) {
          showToast(err.message || "Could not read the selected file.", "error", "Upload Failed");
        }
      });
      return;
    }

    if (activeStudioTab === "skills") {
      const skills = Array.isArray(state.skills) ? state.skills : [];
      body.innerHTML = `
        <div class="studio-section-stack">
          <div class="studio-card">
            <span class="mono-label">${skills.length} ENTRIES</span>
            <h4>Skills</h4>
            ${
              skills.length === 0
                ? `<p class="studio-empty-note">No skills added yet.</p>`
                : `<ul class="studio-item-list">${skills
                    .map(
                      (s) => `
                        <li class="studio-item-row">
                          <div class="studio-item-main">
                            <strong>${escapeHTML(s.name)}</strong>
                            <span class="mono-label">${escapeHTML(s.category || "")}${
                              s.proficiency !== null && s.proficiency !== undefined && s.proficiency !== ""
                                ? ` · ${escapeHTML(String(s.proficiency))}%`
                                : ""
                            }</span>
                          </div>
                          <div class="studio-item-actions">
                            <button type="button" class="btn btn-xs btn-ghost" data-edit-item="skill" data-id="${escapeHTML(s.id)}">Edit</button>
                          </div>
                        </li>`
                    )
                    .join("")}</ul>`
            }
            <div style="margin-top:0.75rem;">
              <button type="button" class="btn btn-primary btn-sm" data-quick-add="skill">+ Add Skill</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (activeStudioTab === "projects") {
      const projects = Array.isArray(state.projects) ? state.projects : [];
      body.innerHTML = `
        <div class="studio-section-stack">
          <div class="studio-card">
            <span class="mono-label">${projects.length} ENTRIES</span>
            <h4>Projects</h4>
            ${
              projects.length === 0
                ? `<p class="studio-empty-note">No projects added yet.</p>`
                : `<ul class="studio-item-list">${projects
                    .map(
                      (p) => `
                        <li class="studio-item-row">
                          <div class="studio-item-main">
                            <strong>${escapeHTML(p.title)}</strong>
                            <span class="mono-label">${escapeHTML(p.demoUrl || p.githubUrl || "No link")}</span>
                          </div>
                          <div class="studio-item-actions">
                            <button type="button" class="btn btn-xs btn-ghost" data-edit-item="project" data-id="${escapeHTML(p.id)}">Edit</button>
                          </div>
                        </li>`
                    )
                    .join("")}</ul>`
            }
            <div style="margin-top:0.75rem;">
              <button type="button" class="btn btn-primary btn-sm" data-quick-add="project">+ Add Project</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (activeStudioTab === "inbox") {
      const messages = state.messages || [];
      if (messages.length === 0) {
        body.innerHTML = `
          <div class="empty-state-box">
            <span class="mono-label">INBOX</span>
            <h3>No messages received yet</h3>
            <p>Submissions from the Contact form are emailed to your Gmail inbox and saved locally here so you can review them anytime.</p>
          </div>
        `;
        return;
      }

      body.innerHTML = `
        <div class="studio-section-stack">
          ${messages
            .map(
              (m) => `
            <article class="inbox-item">
              <div class="inbox-item-head">
                <strong>${escapeHTML(m.subject)}</strong>
                <span class="mono-label">${escapeHTML(new Date(m.createdAt).toLocaleDateString())}</span>
              </div>
              <p style="font-size:0.85rem; color:var(--text-muted);">
                From: ${escapeHTML(m.name)} (${escapeHTML(m.email)})
              </p>
              <p style="font-size:0.92rem; white-space:pre-line; margin-top:0.25rem;">${escapeHTML(m.message)}</p>
              <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:0.5rem;">
                <button type="button" class="btn btn-xs btn-danger-outline" data-delete-message="${escapeHTML(m.id)}">Delete</button>
                <a href="mailto:${escapeHTML(m.email)}?subject=${encodeURIComponent("Re: " + m.subject)}" class="btn btn-xs btn-secondary">Reply via Email</a>
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      `;

      body.querySelectorAll("[data-delete-message]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const msgId = btn.dataset.deleteMessage;
          const ok = await requestConfirm({
            title: "Delete Message",
            message: "Remove this saved contact message from your local inbox?"
          });
          if (!ok) return;
          await commitState((draft) => {
            draft.messages = (draft.messages || []).filter((m) => m.id !== msgId);
          }, "Message deleted.");
        });
      });
      return;
    }

    if (activeStudioTab === "data") {
      body.innerHTML = `
        <div class="studio-section-stack">
          <div class="studio-card">
            <span class="mono-label">BACKUP</span>
            <h4>Export Portfolio JSON</h4>
            <p>Download a complete backup of your portfolio content and uploaded images as a JSON file.</p>
            <div>
              <button type="button" class="btn btn-primary btn-sm" id="exportJsonBtn">Download JSON Backup</button>
            </div>
          </div>

          <div class="studio-card">
            <span class="mono-label">RESTORE</span>
            <h4>Import Portfolio JSON</h4>
            <p>Restore your portfolio from a previously exported JSON backup file.</p>
            <div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Choose JSON File
                <input type="file" accept="application/json,.json" id="importJsonInput" class="file-input-hidden">
              </label>
            </div>
          </div>

          <div class="studio-card">
            <span class="mono-label">RESET</span>
            <h4>Reset Portfolio Data</h4>
            <p>Clear all saved entries and restore the clean editable placeholder template.</p>
            <div>
              <button type="button" class="btn btn-danger-outline btn-sm" id="resetPortfolioBtn">Reset Everything</button>
            </div>
          </div>
        </div>
      `;

      body.querySelector("#exportJsonBtn").addEventListener("click", () => {
        const data = appRef.getState();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `carl-alcantara-portfolio-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showToast("Portfolio backup downloaded.", "success");
      });

      body.querySelector("#importJsonInput").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const validated = Store.validateImportedPayload(parsed);
          const confirmed = await requestConfirm({
            title: "Import Portfolio Data",
            message: "This will replace your current portfolio content with the imported file. Continue?",
            confirmLabel: "Import & Replace"
          });
          if (!confirmed) {
            e.target.value = "";
            return;
          }
          const saved = await Store.save(validated);
          appRef.setState(saved);
          Render.renderAll(saved, appRef.getActiveSkillCategory());
          renderStudioTabContent();
          showToast("Portfolio restored from backup.", "success");
        } catch (err) {
          showToast(err.message || "Failed to import JSON file.", "error", "Import Failed");
        }
        e.target.value = "";
      });

      body.querySelector("#resetPortfolioBtn").addEventListener("click", async () => {
        const confirmed = await requestConfirm({
          title: "Reset All Portfolio Data",
          message: "This will permanently remove your uploaded images, skills, certificates, achievements, and projects from browser storage.",
          confirmLabel: "Reset Portfolio"
        });
        if (!confirmed) return;
        const fresh = await Store.reset();
        appRef.setState(fresh);
        Render.renderAll(fresh, "All");
        renderStudioTabContent();
        showToast("Portfolio reset to clean template.", "success");
      });
    }
  }

  /* ------------------------------------------------------------------------
     CONTACT FORM SUBMISSION
     ------------------------------------------------------------------------ */

  // Sends one message to the Gmail inbox through Web3Forms. The access key is
  // public by design, so it is safe in client-side code.
  async function deliverContactMessage({ name, email, subject, message }) {
    const accessKey = String(CONFIG.CONTACT_ACCESS_KEY || "").trim();
    if (!accessKey || !CONFIG.CONTACT_ENDPOINT) {
      return { sent: false, reason: "not-configured" };
    }

    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;

    try {
      const res = await fetch(CONFIG.CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `Portfolio message: ${subject}`,
          from_name: "Portfolio Contact Form",
          name,
          email,
          replyto: email,
          message
        }),
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) return { sent: true };
      return { sent: false, reason: data.message || `HTTP ${res.status}` };
    } catch (err) {
      const reason = err && err.name === "AbortError" ? "Request timed out." : String(err && err.message);
      return { sent: false, reason };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // Backup path: open the visitor's mail app with the message already filled in.
  function openMailFallback({ subject, message, name, email }) {
    const to = String(CONFIG.CONTACT_INBOX || "").trim();
    if (!to) return;
    const body = `${message}\n\n—\nFrom: ${name}\nEmail: ${email}`;
    const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
  }

  function bindContactForm() {
    const form = document.getElementById("contactForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById("contactSenderName");
      const emailInput = document.getElementById("contactSenderEmail");
      const subjectInput = document.getElementById("contactSubject");
      const messageInput = document.getElementById("contactMessage");

      const fields = [
        { el: nameInput, errId: "errContactName", check: (v) => v.length >= 2, msg: "Please enter your name." },
        { el: emailInput, errId: "errContactEmail", check: isValidEmail, msg: "Please enter a valid email address." },
        { el: subjectInput, errId: "errContactSubject", check: (v) => v.length >= 2, msg: "Please enter a subject." },
        { el: messageInput, errId: "errContactMessage", check: (v) => v.length >= 5, msg: "Please write a message (at least 5 characters)." }
      ];

      let valid = true;
      fields.forEach(({ el, errId, check, msg }) => {
        const val = el.value.trim();
        const group = el.closest(".field-group");
        const errEl = document.getElementById(errId);
        if (!check(val)) {
          valid = false;
          group.classList.add("has-error");
          errEl.textContent = msg;
        } else {
          group.classList.remove("has-error");
          errEl.textContent = "";
        }
      });

      if (!valid) {
        showToast("Please complete all required contact fields.", "error", "Form Error");
        return;
      }

      const payload = {
        id: uid("msg"),
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        subject: subjectInput.value.trim(),
        message: messageInput.value.trim(),
        createdAt: new Date().toISOString()
      };

      const submitBtn = form.querySelector('button[type="submit"]');
      const buttonLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }

      const delivery = await deliverContactMessage(payload);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = buttonLabel;
      }

      const savedOk = await commitState((draft) => {
        draft.messages = draft.messages || [];
        draft.messages.unshift(payload);
      }, null);

      if (savedOk) {
        form.reset();
      }

      if (delivery.sent) {
        showToast("Message sent to " + CONFIG.CONTACT_INBOX + ".", "success", "Message Sent");
        return;
      }

      if (delivery.reason === "not-configured") {
        openMailFallback(payload);
        showToast("Email delivery is not set up yet. Your mail app opened instead.", "error", "Delivery Not Set Up");
        return;
      }

      openMailFallback(payload);
      showToast("Could not send right now. Your mail app opened as a backup.", "error", "Send Failed");
    });
  }

  /* ------------------------------------------------------------------------
     GLOBAL CMS EVENT DELEGATION
     ------------------------------------------------------------------------ */
  function initCMS(appController) {
    appRef = appController;

    // Studio Drawer triggers
    document.getElementById("openStudioBtn")?.addEventListener("click", () => openStudioDrawer("resume"));
    document.getElementById("manageSkillsBtn")?.addEventListener("click", () => openStudioDrawer("skills"));
    document.getElementById("manageMessagesBtn")?.addEventListener("click", () => openStudioDrawer("inbox"));
    document.getElementById("closeStudioBtn")?.addEventListener("click", closeStudioDrawer);
    document.getElementById("studioBackdrop")?.addEventListener("click", closeStudioDrawer);

    document.querySelectorAll(".studio-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeStudioTab = tab.dataset.studioTab;
        renderStudioTabContent();
      });
    });

    // CRUD & Lightbox & Confirm modal close triggers
    document.getElementById("closeCrudModalBtn")?.addEventListener("click", closeCrudModal);
    document.getElementById("crudModalBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "crudModalBackdrop") closeCrudModal();
    });

    document.getElementById("closeLightboxBtn")?.addEventListener("click", closeLightbox);
    document.getElementById("lightboxBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "lightboxBackdrop") closeLightbox();
    });

    document.getElementById("closeConfirmBtn")?.addEventListener("click", () => closeConfirm(false));
    document.getElementById("confirmCancelBtn")?.addEventListener("click", () => closeConfirm(false));
    document.getElementById("confirmProceedBtn")?.addEventListener("click", () => closeConfirm(true));
    document.getElementById("confirmBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "confirmBackdrop") closeConfirm(false);
    });

    // Top-level Add Buttons
    document.getElementById("addSkillBtn")?.addEventListener("click", () => {
      const cat = appRef.getActiveSkillCategory();
      openSkillModal(null, cat === "All" ? "Technical Skills" : cat);
    });
    document.getElementById("addCertificateBtn")?.addEventListener("click", () => openCertificateModal());
    document.getElementById("addAchievementBtn")?.addEventListener("click", () => openAchievementModal());
    document.getElementById("addProjectBtn")?.addEventListener("click", () => openProjectModal());

    // Delegated clicks across main & studio
    document.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (actionBtn) {
        const act = actionBtn.dataset.action;
        if (act === "upload-profile-photo") openProfilePhotoModal();
        if (act === "remove-profile-photo") handleRemoveProfilePhoto();
        return;
      }

      const editSectionBtn = e.target.closest("[data-edit-section]");
      if (editSectionBtn) {
        const sec = editSectionBtn.dataset.editSection;
        if (sec === "profile") openEditProfileModal();
        if (sec === "about") openEditAboutModal();
        if (sec === "contact") openEditContactModal();
        return;
      }

      const quickAddBtn = e.target.closest("[data-quick-add]");
      if (quickAddBtn) {
        const kind = quickAddBtn.dataset.quickAdd;
        if (kind === "skill") openSkillModal(null, quickAddBtn.dataset.defaultCategory || "Technical Skills");
        if (kind === "certificate") openCertificateModal();
        if (kind === "achievement") openAchievementModal();
        if (kind === "project") openProjectModal();
        return;
      }

      const editItemBtn = e.target.closest("[data-edit-item]");
      if (editItemBtn) {
        const type = editItemBtn.dataset.editItem;
        const id = editItemBtn.dataset.id;
        if (type === "skill") openSkillModal(id);
        if (type === "certificate") openCertificateModal(id);
        if (type === "achievement") openAchievementModal(id);
        if (type === "project") openProjectModal(id);
        return;
      }

      const deleteItemBtn = e.target.closest("[data-delete-item]");
      if (deleteItemBtn) {
        const type = deleteItemBtn.dataset.deleteItem;
        const id = deleteItemBtn.dataset.id;
        if (type === "skill") deleteSkill(id);
        if (type === "certificate") deleteCertificate(id);
        if (type === "achievement") deleteAchievement(id);
        if (type === "project") deleteProject(id);
        return;
      }

      const lightboxTrigger = e.target.closest("[data-lightbox-type]");
      if (lightboxTrigger) {
        const type = lightboxTrigger.dataset.lightboxType;
        const id = lightboxTrigger.dataset.id;
        const state = appRef.getState();

        if (type === "certificate") {
          const cert = state.certificates.find((c) => c.id === id);
          if (cert && cert.image) {
            openLightbox({
              title: cert.title,
              meta: `CERTIFICATE — ${cert.issuer}`,
              caption: `Issued: ${formatDateDisplay(cert.date)}`,
              imageSrc: cert.image
            });
          }
        } else if (type === "achievement") {
          const ach = state.achievements.find((a) => a.id === id);
          if (ach && ach.image) {
            openLightbox({
              title: ach.title,
              meta: `ACHIEVEMENT — ${formatDateDisplay(ach.date)}`,
              caption: ach.description,
              imageSrc: ach.image
            });
          }
        } else if (type === "project") {
          const proj = state.projects.find((p) => p.id === id);
          if (proj && proj.image) {
            openLightbox({
              title: proj.title,
              meta: "PROJECT PREVIEW",
              caption: proj.description,
              imageSrc: proj.image
            });
          }
        }
      }
    });

    bindContactForm();
  }

  ns.CMS = {
    initCMS,
    closeCrudModal,
    closeLightbox,
    closeConfirm,
    closeStudioDrawer
  };
})(window.CarlPortfolio);
