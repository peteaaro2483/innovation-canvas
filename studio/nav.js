(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});
  const THEME_KEY = "bandStudioTheme";

  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.body.classList.remove("theme-light", "theme-dark");
    document.body.classList.add("theme-" + t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    const iconEl = document.getElementById("themeToggleIcon");
    if (iconEl) {
      iconEl.innerHTML = t === "dark"
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
        : '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
    }
  }

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch (e) {}
    return "light"; // Studio Paper (Light) default
  }

  function showToast(msg) {
    let el = document.getElementById("studioToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "studioToast";
      el.className = "studio-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.remove("show");
    }, 2800);
  }

  function init(options) {
    const opts = options || {};
    const activePage = opts.activePage || "hub"; // 'hub' | 'scale' | 'songs'
    const currentKey = opts.currentInstrumentKey || null;
    const currentInst = currentKey ? BS.getInstrument(currentKey) : null;

    applyTheme(getSavedTheme());

    const header = document.getElementById("studioHeader");
    if (!header) return;

    const songsHref = currentKey ? ("songs.html?instrument=" + encodeURIComponent(currentKey)) : "songs.html";
    const scaleHref = currentInst ? currentInst.href : "trumpet-practice.html";

    // Build categorized switcher popover items
    let menuHtml = "";
    BS.FAMILIES.forEach(function (fam, famIdx) {
      if (famIdx > 0) menuHtml += '<div class="switcher-divider"></div>';
      menuHtml += '<div class="switcher-section-title">' + fam.label + "</div>";
      fam.keys.forEach(function (k) {
        const inst = BS.INSTRUMENTS[k];
        const isAct = k === currentKey;
        const check = isAct
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--st-brand)"><path d="M20 6 9 17l-5-5"/></svg>'
          : "";
        menuHtml +=
          '<a href="' + inst.href + '" class="switcher-item' + (isAct ? " active" : "") + '">' +
            '<span class="switcher-item-left"><span class="fam-dot ' + inst.family + '"></span>' + inst.name + "</span>" +
            '<span class="switcher-item-meta st-tabular">' + inst.keyLabel + check + "</span>" +
          "</a>";
      });
    });

    const switcherLabel = currentInst ? (currentInst.shortName + " · " + currentInst.keyLabel) : "Switch Instrument";
    const switcherDot = currentInst
      ? '<span class="fam-dot ' + currentInst.family + '"></span>'
      : '<span class="fam-dot brass"></span>';

    header.className = "studio-header";
    header.innerHTML =
      '<div class="studio-header-inner">' +
        '<div class="header-left">' +
          '<a href="bandpracticestudio.html" class="brand-link">' +
            '<span class="brand-mark">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
            "</span>" +
            "<span>Band Practice Studio</span>" +
          "</a>" +
          '<nav class="primary-nav" aria-label="Primary">' +
            '<a href="bandpracticestudio.html" class="nav-link' + (activePage === "hub" ? " active" : "") + '">Instruments</a>' +
            '<a href="' + scaleHref + '" class="nav-link' + (activePage === "scale" ? " active" : "") + '">Scale Builder</a>' +
            '<a href="' + songsHref + '" class="nav-link' + (activePage === "songs" ? " active" : "") + '">Song Studio</a>' +
          "</nav>" +
        "</div>" +
        '<div class="header-right">' +
          '<div class="switcher-wrap" id="switcherWrap">' +
            '<button type="button" class="switcher-btn" id="switcherBtn" aria-haspopup="true" aria-expanded="false">' +
              switcherDot +
              "<span>" + switcherLabel + "</span>" +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:var(--st-ink-muted)"><path d="m6 9 6 6 6-6"/></svg>' +
            "</button>" +
            '<div class="switcher-menu" id="switcherMenu" role="menu">' + menuHtml + "</div>" +
          "</div>" +
          '<button type="button" class="icon-btn" id="themeToggleBtn" title="Toggle Studio Paper / Evening Stand theme" aria-label="Toggle color theme">' +
            '<svg id="themeToggleIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"></svg>' +
          "</button>" +
          (activePage !== "hub"
            ? '<div class="mic-pill" id="headerMicPill"><span class="mic-pill-dot"></span><span id="headerMicText">Mic Off</span></div>'
            : "") +
        "</div>" +
      "</div>";

    applyTheme(getSavedTheme());

    const btn = document.getElementById("switcherBtn");
    const menu = document.getElementById("switcherMenu");
    const wrap = document.getElementById("switcherWrap");

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      const open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });

    document.getElementById("themeToggleBtn").addEventListener("click", function () {
      const next = document.body.classList.contains("theme-dark") ? "light" : "dark";
      applyTheme(next);
    });
  }

  function setMicStatus(isListening) {
    const pill = document.getElementById("headerMicPill");
    const txt = document.getElementById("headerMicText");
    if (!pill || !txt) return;
    pill.classList.toggle("listening", !!isListening);
    txt.textContent = isListening ? "Listening" : "Mic Off";
  }

  BS.Nav = {
    init: init,
    setMicStatus: setMicStatus,
    showToast: showToast,
    applyTheme: applyTheme
  };
})(typeof window !== "undefined" ? window : globalThis);
