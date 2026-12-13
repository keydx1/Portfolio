/* Apply saved theme before first paint to prevent flash of wrong theme */
(function () {
  try {
    var saved = window.localStorage.getItem("carl_alcantara_theme");
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    }
  } catch (_) {
    // Ignore storage access errors
  }
})();
