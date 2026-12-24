/* MAXONA — accessible navigation and dialogs. Language pages have their own URLs. */
(function () {
  "use strict";
  var MOBILE_BREAKPOINT = 960;
  var body = document.body;
  var language = document.documentElement.lang === "de" ? "de" : "en";
  var dictionary = typeof TRANSLATIONS !== "undefined" ? TRANSLATIONS[language] : null;
  var menuButton = document.getElementById("mobile-menu-button");
  var mobileMenu = document.getElementById("mobile-menu");
  var switcher = document.querySelector("[data-lang-switcher]");
  var langToggle = document.getElementById("lang-toggle");
  var langMenu = document.getElementById("lang-menu");
  var activeDialog = null;
  var previousOverflow = "";

  // A local file:// preview does not resolve a directory to index.html.
  // Keep the clean, crawlable / and /de/ links on HTTP(S) hosting.
  if (window.location.protocol === "file:") {
    document.querySelectorAll("[data-lang-option]").forEach(function (link) {
      var nextLanguage = link.getAttribute("data-lang-option");
      if (nextLanguage === "en") {
        link.setAttribute("href", language === "de" ? "../index.html" : "./index.html");
      } else if (nextLanguage === "de") {
        link.setAttribute("href", language === "de" ? "./index.html" : "de/index.html");
      }
    });
  }

  function setMenuState(open) {
    if (!menuButton) return;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", dictionary
      ? dictionary[open ? "menu.close" : "menu.open"]
      : (language === "de" ? (open ? "Menü schließen" : "Menü öffnen")
        : (open ? "Close menu" : "Open menu")));
  }

  function closeLanguageMenu(restoreFocus) {
    if (!switcher || !langMenu || !langToggle) return;
    switcher.classList.remove("is-open");
    langToggle.setAttribute("aria-expanded", "false");
    langMenu.hidden = true;
    if (restoreFocus) langToggle.focus();
  }

  function openLanguageMenu() {
    if (!switcher || !langMenu || !langToggle) return;
    switcher.classList.add("is-open");
    langToggle.setAttribute("aria-expanded", "true");
    langMenu.hidden = false;
    var active = langMenu.querySelector('[aria-current="page"]') || langMenu.querySelector("a");
    if (active) active.focus();
  }

  function finishClose(dialog) {
    if (activeDialog !== dialog) return;
    activeDialog = null;
    body.style.overflow = previousOverflow;
    previousOverflow = "";
    if (dialog === mobileMenu) setMenuState(false);
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    dialog.close();
    finishClose(dialog);
  }

  function openDialog(dialog) {
    if (!dialog || typeof dialog.showModal !== "function" || dialog.open) return;
    closeLanguageMenu(false);
    if (activeDialog) closeDialog(activeDialog);
    previousOverflow = body.style.overflow;
    dialog.showModal();
    activeDialog = dialog;
    body.style.overflow = "hidden";
    if (dialog === mobileMenu) setMenuState(true);
    var focusTarget = dialog.querySelector("[data-modal-close], #mobile-menu-close");
    if (focusTarget) focusTarget.focus();
  }

  function focusAnchorAfterClose(link) {
    var href = link.getAttribute("href");
    if (!href || href.charAt(0) !== "#" || href === "#") return;
    var target = document.getElementById(href.slice(1));
    if (!target) return;
    window.requestAnimationFrame(function () {
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
        target.addEventListener("blur", function () { target.removeAttribute("tabindex"); }, {once:true});
      }
      target.focus({preventScroll:true});
    });
  }

  document.querySelectorAll("dialog").forEach(function (dialog) {
    dialog.addEventListener("close", function () { finishClose(dialog); });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog && dialog.classList.contains("modal-overlay")) closeDialog(dialog);
    });
    dialog.querySelectorAll("[data-modal-close], #mobile-menu-close").forEach(function (button) {
      button.addEventListener("click", function () { closeDialog(dialog); });
    });
    dialog.querySelectorAll("[data-modal-jump], .mobile-overlay-nav a, .mobile-overlay-actions a, .mobile-overlay-lang a").forEach(function (link) {
      link.addEventListener("click", function () {
        closeDialog(dialog);
        focusAnchorAfterClose(link);
      });
    });
  });

  document.querySelectorAll("[data-modal-open]").forEach(function (button) {
    var dialog = document.getElementById(button.getAttribute("data-modal-open"));
    if (!dialog) return;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    button.addEventListener("click", function () { openDialog(dialog); });
  });

  if (menuButton && mobileMenu) {
    menuButton.addEventListener("click", function () {
      if (mobileMenu.open) closeDialog(mobileMenu);
      else openDialog(mobileMenu);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > MOBILE_BREAKPOINT && mobileMenu.open) {
        closeDialog(mobileMenu);
        var brand = document.querySelector(".brand");
        if (brand) brand.focus();
      }
    });
  }

  if (switcher && langToggle && langMenu) {
    langToggle.addEventListener("click", function () {
      if (langMenu.hidden) openLanguageMenu();
      else closeLanguageMenu(false);
    });
    switcher.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !switcher.contains(event.relatedTarget)) closeLanguageMenu(false);
    });
    document.addEventListener("click", function (event) {
      if (!switcher.contains(event.target)) closeLanguageMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !langMenu.hidden) {
        closeLanguageMenu(true);
      }
    });
  }

  var year = document.getElementById("current-year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
