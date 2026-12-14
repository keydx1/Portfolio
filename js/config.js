/* ==========================================================================
   APPLICATION CONFIGURATION & DEFAULT DATA SCHEMA
   ========================================================================== */

window.CarlPortfolio = window.CarlPortfolio || {};

window.CarlPortfolio.CONFIG = {
  STORAGE_KEY: "carl_alcantara_portfolio_v1",
  THEME_PREF_KEY: "carl_alcantara_theme",
  IDB_NAME: "CarlPortfolioDB",
  IDB_STORE: "portfolio_store",
  IDB_RECORD_KEY: "main_state",
  IDB_VERSION: 1,
  MAX_IMAGE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB

  // Contact form delivery: every submission is emailed to CONTACT_INBOX.
  // Web3Forms sends the message to the mailbox that owns the access key, so
  // the key must be created with CONTACT_INBOX. The key is public by design;
  // it only lets a visitor send mail to you. Get it at https://web3forms.com
  CONTACT_ENDPOINT: "https://api.web3forms.com/submit",
  CONTACT_ACCESS_KEY: "",
  CONTACT_INBOX: "carlalcantara22sh@gmail.com",
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  DEFAULT_PORTRAIT_PATH: "assets/images/portrait.jpg",
  SKILL_CATEGORIES: [
    "Technical Skills",
    "Programming Languages",
    "Framework & Libraries",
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
      name: "Carl Ivan U. Alcantara",
      tagline:
        "Welcome to my personal portfolio. Explore my skills, certificates, achievements, and projects.",
      availability: "Available for Opportunities",
      location: "Aplaya, Bongabong, Oriental Mindoro",
      photo: ""
    },
    about: {
      intro:
        "I am Carl Ivan U. Alcantara, an aspiring web developer from Oriental Mindoro. I build clean, responsive websites and keep learning how to make them secure and easy to use. I am open to opportunities where I can grow and contribute.",
      background:
        "My background is in Information Technology and web development. I have experience with programming languages such as PHP, C#, HTML, CSS, JavaScript, C++, TypeScript, and Python. I also work with frameworks and libraries such as Laravel, React, Bootstrap, and Tailwind CSS. Additionally, I continue to expand my knowledge of databases and cybersecurity fundamentals.",
      interests:
        "I am interested in web development, UI/UX design, cybersecurity, and computer networking. I enjoy turning ideas into clean interfaces and learning how systems stay secure.",
      goals:
        "My goal is to grow into a full-stack developer, earn a lot of money, and achieve financial success. I want to build projects that solve real-world problems and provide people with a smooth and user-friendly experience.",
      objectives:
        "I aim to join a team where I can build responsive web applications, strengthen my technical and soft skills, and deliver reliable work. I also want to contribute to projects with a clear, positive impact."
    },
    skills: [
      { id: "skill_web_development", name: "Web Development", category: "Technical Skills", proficiency: 50 },
      { id: "skill_cybersecurity_fundamentals", name: "Cybersecurity Fundamentals", category: "Technical Skills", proficiency: 10 },
      { id: "skill_ui_ux_design", name: "UI/UX Design", category: "Technical Skills", proficiency: 20 },
      { id: "skill_full_stack_developer", name: "Full Stack Development", category: "Technical Skills", proficiency: 50 },
      { id: "skill_computer_networking", name: "Computer Networking", category: "Technical Skills", proficiency: 30 },
      { id: "skill_web_exploitation", name: "Web Exploitation", category: "Technical Skills", proficiency: 20 },
      { id: "skill_forensics", name: "Forensics", category: "Technical Skills", proficiency: 5 },
      { id: "skill_reverse_engineering", name: "Reverse Engineering", category: "Technical Skills", proficiency: 10 },
      { id: "skill_cryptography", name: "Cryptography", category: "Technical Skills", proficiency: 10 },
      { id: "skill_php", name: "PHP", category: "Programming Languages", proficiency: 50 },
      { id: "skill_csharp", name: "C#", category: "Programming Languages", proficiency: 40 },
      { id: "skill_html_css", name: "HTML & CSS", category: "Programming Languages", proficiency: 80 },
      { id: "skill_javascript", name: "JavaScript", category: "Programming Languages", proficiency: 40 },
      { id: "skill_cpp", name: "C++", category: "Programming Languages", proficiency: 20 },
      { id: "skill_typescript", name: "TypeScript", category: "Programming Languages", proficiency: 20 },
      { id: "skill_python", name: "Python", category: "Programming Languages", proficiency: 10 },
      { id: "skill_laravel", name: "Laravel", category: "Framework & Libraries", proficiency: 35 },
      { id: "skill_react", name: "React", category: "Framework & Libraries", proficiency: 30 },
      { id: "skill_bootstrap", name: "Bootstrap", category: "Framework & Libraries", proficiency: 20 },
      { id: "skill_tailwind", name: "Tailwind CSS", category: "Framework & Libraries", proficiency: 20 },
      { id: "skill_vscode", name: "Visual Studio Code", category: "Tools", proficiency: null },
      { id: "skill_git_github", name: "Git & GitHub", category: "Tools", proficiency: null },
      { id: "skill_laragon", name: "Laragon", category: "Tools", proficiency: null },
      { id: "skill_mysql_workbench", name: "MySQL Workbench", category: "Tools", proficiency: null },
      { id: "skill_figma", name: "Figma", category: "Tools", proficiency: null },
      { id: "skill_visual_studio_2022", name: "Visual Studio 2022", category: "Tools", proficiency: null },
      { id: "skill_packet_tracer", name: "Cisco Packet Tracer", category: "Tools", proficiency: null },
      { id: "skill_photoshop", name: "Adobe Photoshop", category: "Tools", proficiency: null },
      { id: "skill_docker", name: "Docker", category: "Tools", proficiency: null },
      { id: "skill_communication", name: "Communication", category: "Soft Skills", proficiency: null },
      { id: "skill_teamwork", name: "Teamwork", category: "Soft Skills", proficiency: null },
      { id: "skill_problem_solving", name: "Problem-Solving", category: "Soft Skills", proficiency: null },
      { id: "skill_critical_thinking", name: "Critical Thinking", category: "Soft Skills", proficiency: null },
      { id: "skill_creativity", name: "Creativity", category: "Soft Skills", proficiency: null },
      { id: "skill_decision_making", name: "Decision-Making", category: "Soft Skills", proficiency: null },
      { id: "skill_willingness_to_learn", name: "Willingness to Learn", category: "Soft Skills", proficiency: null },
      { id: "skill_analytical_thinking", name: "Analytical Thinking", category: "Soft Skills", proficiency: null },
      { id: "skill_time_management", name: "Time Management", category: "Soft Skills", proficiency: null },
      { id: "skill_leadership", name: "Leadership", category: "Soft Skills", proficiency: null }
    ],
    certificates: [],
    achievements: [],
    projects: [
      {
        id: "project_petcareplus_rsvp",
        title: "RSVP Event",
        description:
          "Event invitation, RSVP, and attendance management system for PetCarePlus. Guests confirm their attendance online, and the organizer tracks all responses in one place.",
        technologies: [],
        githubUrl: "",
        demoUrl: "https://rsvp.petcareplus.tech/",
        image: "assets/images/petcareplus-logo.svg"
      }
    ],
    resume: null,
    contact: {
      email: "carlalcantara22sh@gmail.com",
      headline:
        "Have a question, project idea, or opportunity to discuss? Send a direct message using the form or connect via the links below.",
      // Default social links shown in the Contact section.
      // Replace the placeholder URLs with your real profile links,
      // or edit them anytime via "Edit Contact Info" / Portfolio Manager.
      socials: [
        { id: "soc_facebook", label: "Facebook", url: "https://www.facebook.com/share/1KbwyQP8Hi/" },
        { id: "soc_instagram", label: "Instagram", url: "https://www.instagram.com/crl.keyd/" },
        { id: "soc_github", label: "GitHub", url: "https://github.com/keydx1" },
        { id: "soc_gmail", label: "Gmail", url: "mailto:carlalcantara22sh@gmail.com" }
      ]
    },
    messages: []
  };
};
