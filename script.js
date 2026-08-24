(function () {
  "use strict";

  var STORAGE_KEY = "maxona-lang";
  var DEFAULT_LANG = "en";
  var SUPPORTED = { en: true, de: true, ua: true };
  var HTML_LANG = { en: "en-US", de: "de", ua: "uk" };
  var LANG_SHORT = { en: "EN", de: "DE", ua: "UA" };

  var currentLang = DEFAULT_LANG;
  var i18nIndex = null;
  var menuButton = null;
  var mobileMenu = null;
  var langSwitcher = null;
  var langToggle = null;
  var langMenu = null;

  function getStoredLang() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      return SUPPORTED[stored] ? stored : DEFAULT_LANG;
    } catch (err) {
      return DEFAULT_LANG;
    }
  }

  function buildI18nIndex() {
    var text = new Map();
    var html = new Map();

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!text.has(key)) {
        text.set(key, []);
      }
      text.get(key).push(el);
    });

    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (!html.has(key)) {
        html.set(key, []);
      }
      html.get(key).push(el);
    });

    var aria = new Map();
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (!aria.has(key)) {
        aria.set(key, []);
      }
      aria.get(key).push(el);
    });

    return {
      text: text,
      html: html,
      aria: aria,
      mailBuy: document.querySelectorAll('[data-i18n-mail="buy"]'),
      mailAsk: document.querySelectorAll('[data-i18n-mail="ask"]'),
      langOptions: document.querySelectorAll("[data-lang-option]")
    };
  }

  function encodeMailParam(value) {
    return encodeURIComponent(value).replace(/%20/g, "%20");
  }

  function buildMailto(email, subjectKey, bodyKey, dict) {
    var subject = encodeMailParam(dict[subjectKey] || "");
    var body = encodeMailParam(dict[bodyKey] || "");
    return "mailto:" + email + "?subject=" + subject + "&body=" + body;
  }

  function updateMenuAria() {
    if (!menuButton || !mobileMenu) {
      return;
    }
    var dict = TRANSLATIONS[currentLang];
    var isOpen = mobileMenu.classList.contains("is-open");
    menuButton.setAttribute("aria-label", isOpen ? dict["menu.close"] : dict["menu.open"]);
  }

  function updateLangSwitcherUI() {
    if (!langToggle || !langMenu) {
      return;
    }

    var short = LANG_SHORT[currentLang];
    var label = langToggle.querySelector(".lang-switcher-short");
    if (label) {
      label.textContent = short;
    }
    langToggle.setAttribute("aria-label", TRANSLATIONS[currentLang]["lang.label"] + ": " + short);

    i18nIndex.langOptions.forEach(function (btn) {
      var code = btn.getAttribute("data-lang-option");
      var active = code === currentLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function applyLanguage(lang) {
    if (!SUPPORTED[lang] || !TRANSLATIONS[lang]) {
      lang = DEFAULT_LANG;
    }

    currentLang = lang;
    var dict = TRANSLATIONS[lang];

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (err) {
      /* ignore */
    }

    document.documentElement.lang = HTML_LANG[lang] || "en";
    document.documentElement.setAttribute("data-lang", lang);

    i18nIndex.text.forEach(function (elements, key) {
      var value = dict[key];
      if (value === undefined) {
        return;
      }
      for (var i = 0; i < elements.length; i++) {
        elements[i].textContent = value;
      }
    });

    i18nIndex.html.forEach(function (elements, key) {
      var value = dict[key];
      if (value === undefined) {
        return;
      }
      for (var j = 0; j < elements.length; j++) {
        elements[j].innerHTML = value;
      }
    });

    i18nIndex.aria.forEach(function (elements, key) {
      var value = dict[key];
      if (value === undefined) {
        return;
      }
      for (var k = 0; k < elements.length; k++) {
        elements[k].setAttribute("aria-label", value);
      }
    });

    if (dict["meta.title"]) {
      document.title = dict["meta.title"];
    }

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && dict["meta.description"]) {
      metaDesc.setAttribute("content", dict["meta.description"]);
    }

    var email = "info@maxona.ai";
    var buyHref = buildMailto(email, "mail.subject.buy", "mail.body.buy", dict);
    var askHref = buildMailto(email, "mail.subject.ask", "mail.body.ask", dict);

    for (var b = 0; b < i18nIndex.mailBuy.length; b++) {
      i18nIndex.mailBuy[b].setAttribute("href", buyHref);
    }
    for (var a = 0; a < i18nIndex.mailAsk.length; a++) {
      i18nIndex.mailAsk[a].setAttribute("href", askHref);
    }

    updateLangSwitcherUI();
    updateMenuAria();
  }

  function closeLangMenu() {
    if (!langSwitcher || !langToggle || !langMenu) {
      return;
    }
    langSwitcher.classList.remove("is-open");
    langToggle.setAttribute("aria-expanded", "false");
    langMenu.hidden = true;
  }

  function openLangMenu() {
    if (!langSwitcher || !langToggle || !langMenu) {
      return;
    }
    langSwitcher.classList.add("is-open");
    langToggle.setAttribute("aria-expanded", "true");
    langMenu.hidden = false;
  }

  function closeMenu() {
    mobileMenu.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    updateMenuAria();
  }

  function openMenu() {
    mobileMenu.classList.add("is-open");
    menuButton.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    updateMenuAria();
  }

  function initLangSwitcher() {
    langSwitcher = document.querySelector("[data-lang-switcher]");
    langToggle = document.getElementById("lang-toggle");
    langMenu = document.getElementById("lang-menu");

    if (!langSwitcher || !langToggle || !langMenu) {
      return;
    }

    langToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      if (langSwitcher.classList.contains("is-open")) {
        closeLangMenu();
      } else {
        openLangMenu();
      }
    });

    i18nIndex.langOptions.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-lang-option");
        if (next && next !== currentLang) {
          applyLanguage(next);
        }
        closeLangMenu();
      });
    });

    document.addEventListener("click", function (e) {
      if (!langSwitcher.contains(e.target)) {
        closeLangMenu();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeLangMenu();
      }
    });
  }

  function initMobileMenu() {
    menuButton = document.getElementById("mobile-menu-button");
    mobileMenu = document.getElementById("mobile-menu");

    if (!menuButton || !mobileMenu) {
      return;
    }

    var mobileLinks = mobileMenu.querySelectorAll("a");
    var closeBtn = document.getElementById("mobile-menu-close");

    menuButton.addEventListener("click", function () {
      if (mobileMenu.classList.contains("is-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", closeMenu);
    }

    mobileLinks.forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) {
        closeMenu();
      }
    });
  }

  function init() {
    var yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    i18nIndex = buildI18nIndex();
    initLangSwitcher();
    initMobileMenu();
    applyLanguage(getStoredLang());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
