/* ==========================================================================
   APPLICATION CONFIGURATION & DEFAULT DATA SCHEMA
   ========================================================================== */

window.CarlPortfolio = window.CarlPortfolio || {};

window.CarlPortfolio.CONFIG = {
  STORAGE_KEY: "carl_alcantara_portfolio_v1",
  PREVIEW_PREF_KEY: "carl_alcantara_preview_mode",
  THEME_PREF_KEY: "carl_alcantara_theme",
  IDB_NAME: "CarlPortfolioDB",
  IDB_STORE: "portfolio_store",
  IDB_RECORD_KEY: "main_state",
  IDB_VERSION: 1,
  MAX_IMAGE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  DEFAULT_PORTRAIT_PATH: "assets/images/portrait.jpg",
  SKILL_CATEGORIES: [
    "Technical Skills",
    "Programming Languages",
    "Frameworks",
    "Tools",
    "Soft Skills"
  ]
};

/**
 * Returns a fresh, editable placeholder portfolio schema.
 * Contains zero fabricated personal claims, certificates, or achievements.
 */
window.CarlPortfolio.createDefaultState = function createDefaultState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    profile: {
      name: "Carl Alcantara",
      tagline:
        "Welcome to my personal portfolio. Use Edit Mode or the Portfolio Manager to customize this introduction, upload your portrait, and curate your work.",
      availability: "Available for Opportunities",
      location: "Aplaya, Bongabong, Oriental Mindoro",
      photo: ""
    },
    about: {
      intro:
        "Add your personal introduction here. Describe your focus, creative philosophy, and what defines your work.",
      background:
        "Share your educational background, training, or career foundation here.",
      interests:
        "List the technical domains, design disciplines, or subjects you are passionate about.",
      goals:
        "Outline the milestones and personal growth targets you are actively working toward.",
      objectives:
        "Define the professional roles, collaborations, or impact you aim to achieve."
    },
    skills: [],
    certificates: [],
    achievements: [],
    projects: [],
    contact: {
      email: "",
      headline:
        "Have a question, project idea, or opportunity to discuss? Send a direct message using the form or connect via the links below.",
      // Default social links shown in the Contact section.
      // Replace the placeholder URLs with your real profile links,
      // or edit them anytime via "Edit Contact Info" / Portfolio Manager.
      socials: [
        { id: "soc_facebook", label: "Facebook", url: "https://www.facebook.com/share/1KbwyQP8Hi/" },
        { id: "soc_instagram", label: "Instagram", url: "https://www.instagram.com/crl.keyd/" },
        { id: "soc_github", label: "GitHub", url: "https://github.com/keydx1" }
      ]
    },
    messages: []
  };
};
