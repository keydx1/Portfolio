/* ==========================================================================
   INSPECTION DETERRENT (COSMETIC ONLY)
   --------------------------------------------------------------------------
   A browser must download this site's HTML, CSS, and JS to display it.
   This script only stops casual shortcuts. It cannot hide the code:
   browser menus, page saving tools, and network tools still show everything.
   ========================================================================== */

(function () {
  "use strict";

  var inspectorKeys = ["i", "j", "c", "k"];

  function isDevtoolsShortcut(e) {
    var key = String(e.key || "").toLowerCase();

    if (key === "f12") return true;

    if (e.ctrlKey && e.shiftKey && inspectorKeys.indexOf(key) !== -1) return true;
    if (e.metaKey && e.altKey && inspectorKeys.indexOf(key) !== -1) return true;

    if (e.ctrlKey && !e.shiftKey && (key === "u" || key === "s")) return true;
    if (e.metaKey && !e.shiftKey && (key === "u" || key === "s")) return true;

    return false;
  }

  document.addEventListener(
    "contextmenu",
    function (e) {
      e.preventDefault();
    },
    { capture: true }
  );

  document.addEventListener(
    "keydown",
    function (e) {
      if (isDevtoolsShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    { capture: true }
  );
})();
