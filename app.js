/* ==========================================================================
   Zanzibar Special Tour - Lightweight Static App Logic
   Zero dependencies · Fast on 2G/3G · Localized WhatsApp Trip Builder
   ========================================================================== */
(function () {
  "use strict";

  const WA_NUMBER = "255692214714";
  const SUPPORTED_LANGS = ["en", "sw", "fr", "it", "de", "es"];
  const STORAGE_KEY = "hakuna_lang";

  let currentLang = "en";
  let activeCategory = "all";
  const selectedTours = new Set();

  function waUrl(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qLang = (params.get("lang") || "").toLowerCase().slice(0, 2);
      if (SUPPORTED_LANGS.includes(qLang)) return qLang;

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) return saved;

      const browserLangs = navigator.languages || [navigator.language || "en"];
      for (const bl of browserLangs) {
        const code = (bl || "").toLowerCase().slice(0, 2);
        if (SUPPORTED_LANGS.includes(code)) return code;
      }
    } catch (_) {
      // Fallback safely in restricted environments
    }
    return "en";
  }

  function dict() {
    return window.HAKUNA_I18N[currentLang] || window.HAKUNA_I18N.en;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderTours() {
    const grid = document.getElementById("tours-grid");
    if (!grid) return;
    const t = dict();
    const tours = window.HAKUNA_TOURS_DATA || [];

    const html = tours
      .map(function (item) {
        const copy = t.tours[item.id] || window.HAKUNA_I18N.en.tours[item.id];
        const isHidden = activeCategory !== "all" && item.category !== activeCategory;
        const isSelected = selectedTours.has(item.id);
        const msg = t.wa_tour_prefix + copy.t + t.wa_tour_suffix;
        const highlightsHtml = copy.h
          .map(function (h) {
            return "<li>" + escapeHtml(h) + "</li>";
          })
          .join("");

        return (
          '<article class="tour-card" data-category="' + item.category + '"' + (isHidden ? " hidden" : "") + ">" +
            '<div class="tour-img-wrap">' +
              '<img src="' + item.image + '" alt="' + escapeHtml(copy.t) + '" width="640" height="480" loading="lazy" decoding="async">' +
              '<span class="tour-badge">' + escapeHtml(t[item.catKey]) + "</span>" +
              '<span class="tour-duration">' + escapeHtml(t[item.durationKey]) + "</span>" +
            "</div>" +
            '<div class="tour-body">' +
              '<h3 class="tour-title">' + escapeHtml(copy.t) + "</h3>" +
              '<p class="tour-desc">' + escapeHtml(copy.d) + "</p>" +
              '<ul class="tour-highlights">' + highlightsHtml + "</ul>" +
              '<div class="tour-actions">' +
                '<a class="btn btn-whatsapp btn-sm" href="' + waUrl(msg) + '" target="_blank" rel="noopener noreferrer">' +
                  escapeHtml(t.btn_ask_wa) +
                "</a>" +
                '<button type="button" class="btn-select" data-toggle-tour="' + item.id + '" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
                  escapeHtml(isSelected ? t.btn_added : t.btn_add) +
                "</button>" +
              "</div>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");

    grid.innerHTML = html;
  }

  function renderSelectedList() {
    const container = document.getElementById("selected-tours-list");
    const badge = document.getElementById("floating-trip-count");
    const t = dict();

    if (badge) {
      if (selectedTours.size > 0) {
        badge.textContent = String(selectedTours.size);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    if (!container) return;
    if (selectedTours.size === 0) {
      container.innerHTML = '<span class="empty-hint">' + escapeHtml(t.empty_selected) + "</span>";
      return;
    }

    const chips = [];
    selectedTours.forEach(function (id) {
      const copy = t.tours[id] || window.HAKUNA_I18N.en.tours[id];
      if (!copy) return;
      chips.push(
        '<span class="selected-chip">' +
          escapeHtml(copy.t) +
          ' <button type="button" data-remove-tour="' + id + '" aria-label="Remove ' + escapeHtml(copy.t) + '">&times;</button>' +
        "</span>"
      );
    });
    container.innerHTML = chips.join("");
  }

  function updateStaticWhatsAppLinks() {
    const t = dict();
    document.querySelectorAll("[data-wa-type]").forEach(function (el) {
      const type = el.getAttribute("data-wa-type");
      if (type === "transfer") {
        el.setAttribute("href", waUrl(t.wa_transfer));
      } else {
        el.setAttribute("href", waUrl(t.wa_default));
      }
    });
  }

  function applyTranslations() {
    const t = dict();
    document.documentElement.lang = currentLang;
    document.title = t.meta_title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", t.meta_desc);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (t[key]) el.textContent = t[key];
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      if (t[key]) el.setAttribute("placeholder", t[key]);
    });

    const langSelect = document.getElementById("lang-select");
    if (langSelect && langSelect.value !== currentLang) {
      langSelect.value = currentLang;
    }

    updateStaticWhatsAppLinks();
    renderTours();
    renderSelectedList();
  }

  function setLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {}
    applyTranslations();
  }

  function toggleTour(id) {
    if (selectedTours.has(id)) {
      selectedTours.delete(id);
    } else {
      selectedTours.add(id);
    }
    renderTours();
    renderSelectedList();
  }

  function handlePlanSubmit(e) {
    e.preventDefault();
    const t = dict();
    const dates = (document.getElementById("plan-dates").value || "").trim();
    const guests = (document.getElementById("plan-guests").value || "").trim();
    const hotel = (document.getElementById("plan-hotel").value || "").trim();

    const lines = [t.wa_plan_intro];

    if (selectedTours.size > 0) {
      const names = [];
      selectedTours.forEach(function (id) {
        const copy = t.tours[id] || window.HAKUNA_I18N.en.tours[id];
        if (copy) names.push(copy.t);
      });
      lines.push("• " + t.wa_plan_tours + ": " + names.join(", "));
    } else {
      lines.push("• " + t.wa_plan_tours + ": " + t.wa_plan_rec);
    }

    if (dates) lines.push("• " + t.wa_plan_dates + ": " + dates);
    if (guests) lines.push("• " + t.wa_plan_guests + ": " + guests);
    if (hotel) lines.push("• " + t.wa_plan_hotel + ": " + hotel);

    window.open(waUrl(lines.join("\n")), "_blank", "noopener,noreferrer");
  }

  function init() {
    currentLang = detectInitialLang();
    applyTranslations();

    const langSelect = document.getElementById("lang-select");
    if (langSelect) {
      langSelect.addEventListener("change", function (e) {
        setLanguage(e.target.value);
      });
    }

    document.querySelectorAll(".filter-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCategory = btn.getAttribute("data-filter") || "all";
        document.querySelectorAll(".filter-pill").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderTours();
      });
    });

    const grid = document.getElementById("tours-grid");
    if (grid) {
      grid.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-toggle-tour]");
        if (!btn) return;
        toggleTour(btn.getAttribute("data-toggle-tour"));
      });
    }

    const selectedList = document.getElementById("selected-tours-list");
    if (selectedList) {
      selectedList.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-remove-tour]");
        if (!btn) return;
        toggleTour(btn.getAttribute("data-remove-tour"));
      });
    }

    const form = document.getElementById("trip-plan-form");
    if (form) {
      form.addEventListener("submit", handlePlanSubmit);
    }

    const menuToggle = document.getElementById("menu-toggle");
    const mobileNav = document.getElementById("mobile-nav");
    if (menuToggle && mobileNav) {
      menuToggle.addEventListener("click", function () {
        const isOpen = !mobileNav.hidden;
        mobileNav.hidden = isOpen;
        menuToggle.setAttribute("aria-expanded", isOpen ? "false" : "true");
      });
      mobileNav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          mobileNav.hidden = true;
          menuToggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    const floatingWa = document.getElementById("floating-wa");
    const hero = document.querySelector(".hero");
    if (floatingWa && hero && "IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        function (entries) {
          floatingWa.classList.toggle("is-visible", !entries[0].isIntersecting);
        },
        { threshold: 0.1 }
      );
      obs.observe(hero);
    } else if (floatingWa) {
      floatingWa.classList.add("is-visible");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
