(function () {
  var STORAGE_KEY = "chester_wen_a11y_v1";
  var WINDOW_NAME_PREFIX = "CW_A11Y_STATE:";

  var DEFAULTS = {
    text: "normal",
    contrast: false,
    sans: false
  };

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return {
        text: DEFAULTS.text,
        contrast: DEFAULTS.contrast,
        sans: DEFAULTS.sans
      };
    }
    var text = raw.text === "lg" || raw.text === "xl" ? raw.text : "normal";
    return {
      text: text,
      contrast: Boolean(raw.contrast),
      sans: Boolean(raw.sans)
    };
  }

  function readState() {
    // 1. Try localStorage (works on http/https, GitHub Pages, and Chromium/Safari file://)
    try {
      var stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return normalizeState(JSON.parse(stored));
      }
    } catch (_) {
      // Ignore storage access errors in restricted contexts
    }

    // 2. Fallback to window.name (works across separate file:// pages in Firefox)
    try {
      if (typeof window.name === "string" && window.name.indexOf(WINDOW_NAME_PREFIX) === 0) {
        var json = window.name.slice(WINDOW_NAME_PREFIX.length);
        return normalizeState(JSON.parse(json));
      }
    } catch (_) {
      // Ignore parse errors
    }

    return normalizeState(null);
  }

  function saveState(state) {
    var normalized = normalizeState(state);
    var serialized = JSON.stringify(normalized);

    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch (_) {
      // Ignore storage access errors
    }

    try {
      window.name = WINDOW_NAME_PREFIX + serialized;
    } catch (_) {
      // Ignore window.name restrictions
    }
  }

  function applyAttributes(state) {
    var root = document.documentElement;
    if (state.text === "lg" || state.text === "xl") {
      root.setAttribute("data-a11y-text", state.text);
    } else {
      root.removeAttribute("data-a11y-text");
    }

    if (state.contrast) {
      root.setAttribute("data-a11y-contrast", "true");
    } else {
      root.removeAttribute("data-a11y-contrast");
    }

    if (state.sans) {
      root.setAttribute("data-a11y-sans", "true");
    } else {
      root.removeAttribute("data-a11y-sans");
    }
  }

  function syncControls(state) {
    var normalRadio = document.getElementById("a11y-text-normal");
    var lgRadio = document.getElementById("a11y-text-lg");
    var xlRadio = document.getElementById("a11y-text-xl");
    var contrastCheck = document.getElementById("a11y-contrast");
    var sansCheck = document.getElementById("a11y-sans");

    if (normalRadio) normalRadio.checked = state.text === "normal";
    if (lgRadio) lgRadio.checked = state.text === "lg";
    if (xlRadio) xlRadio.checked = state.text === "xl";
    if (contrastCheck) contrastCheck.checked = state.contrast;
    if (sansCheck) sansCheck.checked = state.sans;
  }

  function readControls() {
    var lgRadio = document.getElementById("a11y-text-lg");
    var xlRadio = document.getElementById("a11y-text-xl");
    var contrastCheck = document.getElementById("a11y-contrast");
    var sansCheck = document.getElementById("a11y-sans");

    var text = "normal";
    if (xlRadio && xlRadio.checked) {
      text = "xl";
    } else if (lgRadio && lgRadio.checked) {
      text = "lg";
    }

    return {
      text: text,
      contrast: Boolean(contrastCheck && contrastCheck.checked),
      sans: Boolean(sansCheck && sansCheck.checked)
    };
  }

  function handleControlChange() {
    var nextState = readControls();
    applyAttributes(nextState);
    saveState(nextState);
  }

  function initControls() {
    var currentState = readState();
    applyAttributes(currentState);
    syncControls(currentState);

    var ids = [
      "a11y-text-normal",
      "a11y-text-lg",
      "a11y-text-xl",
      "a11y-contrast",
      "a11y-sans"
    ];

    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.addEventListener("change", handleControlChange);
      }
    }
  }

  // Apply immediately before first paint to prevent flicker between pages
  applyAttributes(readState());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initControls);
  } else {
    initControls();
  }

  // Re-sync when navigating via browser Back/Forward cache (bfcache)
  window.addEventListener("pageshow", function () {
    var currentState = readState();
    applyAttributes(currentState);
    syncControls(currentState);
  });

  // Sync across open tabs in the same origin
  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
      var currentState = readState();
      applyAttributes(currentState);
      syncControls(currentState);
    }
  });
})();
