/* ==========================================================================
   ذوق (Zawq) — Core Site Runtime (Zero Dependencies)
   Loads /data/content.json, hydrates shared chrome & page sections,
   manages RTL formatting, WhatsApp links, FAQ accordion, booking form,
   mobile drawer, and physical scroll reveals.
   ========================================================================== */

export const PREVIEW_STORAGE_KEY = "zawq_content_preview_v1";

/* Site base path.
   Every page declares <body data-base="./"> (root) or data-base="../" (one level deep).
   Content links are authored site-root-absolute ("/packages/", "/assets/images/x.jpg")
   and resolved through siteUrl() so the same files work on GitHub Pages project
   subpaths, on a domain root, and on localhost. */
const SITE_BASE = (() => {
  const raw = typeof document !== "undefined" ? document.body?.dataset?.base || "./" : "./";
  return raw.endsWith("/") ? raw : `${raw}/`;
})();

export function siteUrl(target = "/") {
  const value = String(target ?? "").trim();
  if (!value) return SITE_BASE;
  if (/^(?:[a-z]+:)?\/\//i.test(value) || value.startsWith("data:") || value.startsWith("mailto:") || value.startsWith("tel:")) {
    return value;
  }
  if (value.startsWith("#")) return value;
  return `${SITE_BASE}${value.replace(/^\.?\//, "")}`;
}

const ICONS = {
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 1 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.2"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.2"/><path d="M16.5 14a4.2 4.2 0 0 1 4 4.5"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3.2 2"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3Z"/><path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/></svg>`,
  chalet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5L12 4.5l9 7"/><path d="M5.5 10v9h13v-9"/><path d="M2.5 21c2-1.1 3.8-1.1 5.8 0 2 1.1 3.8 1.1 5.8 0 2-1.1 3.8-1.1 5.8 0"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.8L12 4l8.5 6.8"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.8 20v-5.5h4.4V20"/></svg>`,
  finishing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/><path d="M14.5 14.5l2.5 2.5"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/><path d="M9.5 14.5l1.8 1.8 3.5-3.6"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l7 2.8v5.5c0 4.6-2.9 7.8-7 9.2-4.1-1.4-7-4.6-7-9.2V6.3l7-2.8Z"/><path d="M9.2 12l2 2 3.8-4"/></svg>`,
  droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5S6.5 10 6.5 14.2a5.5 5.5 0 1 0 11 0C17.5 10 12 3.5 12 3.5Z"/><path d="M9.5 15a2.6 2.6 0 0 0 2.5 2.2"/></svg>`,
  compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><polygon points="15.4 8.6 13.4 13.4 8.6 15.4 10.6 10.6 15.4 8.6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.4 4.4L19 7.5"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 11.8a8.2 8.2 0 0 1-12 7.2L4 20.2l1.2-4A8.2 8.2 0 1 1 20.2 11.8Z"/><path d="M9.3 9.2c.2-.4.5-.5.8-.4l.9.4c.2.1.3.4.2.7l-.4.9c.7 1.2 1.7 2.1 2.9 2.7l.9-.4c.3-.1.6 0 .7.2l.4.9c.1.3 0 .6-.4.8-.9.5-2.1.4-3.6-.4-1.5-.8-2.8-2.1-3.6-3.6-.6-1.1-.7-2-.2-2.8Z"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.4 4.5h3l1.3 3.4-1.7 1.4a11.5 11.5 0 0 0 5.7 5.7l1.4-1.7 3.4 1.3v3a1.8 1.8 0 0 1-2 1.8C10.4 18.8 5.2 13.6 4.6 6.5a1.8 1.8 0 0 1 1.8-2Z"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r="0.7" fill="currentColor"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 8h2.5V4.5H14c-2.3 0-3.8 1.5-3.8 3.8V10H8v3.3h2.2V20h3.5v-6.7h2.6l.5-3.3h-3.1V8.7c0-.5.2-.7.8-.7Z"/></svg>`,
  frame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="M20.5 15.5l-4.5-4.3-4.6 4.5-2.6-2.4-5.3 5"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`
};

export function icon(name) {
  return ICONS[name] || ICONS.spark;
}

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/")
  ) {
    return trimmed;
  }
  return "";
}

export function formatPriceAr(price, fallback = "حسب المساحة", currency = "ج.م", prefix = "يبدأ من ") {
  if (price === null || price === undefined || price === "" || Number.isNaN(Number(price))) {
    return fallback;
  }
  const num = Number(price);
  if (num <= 0) return fallback;
  const formatted = new Intl.NumberFormat("ar-EG").format(num);
  return `${prefix}${formatted} ${currency}`;
}

export function buildWhatsAppUrl(phoneDigits, message) {
  const digits = String(phoneDigits || "").replace(/[^\d]/g, "");
  const text = encodeURIComponent(message || "");
  return `https://wa.me/${digits}${text ? `?text=${text}` : ""}`;
}

export function renderMediaSlot({ label, imageUrl = "", aspect = "4 / 3", alt = "" }) {
  const safeSrc = imageUrl ? siteUrl(sanitizeUrl(imageUrl)) : "";
  const hasImg = Boolean(safeSrc);
  return `
    <div class="media-slot ${hasImg ? "has-image" : ""}" style="--slot-aspect: ${esc(aspect)}">
      <span class="media-slot__corner media-slot__corner--ts" aria-hidden="true"></span>
      <span class="media-slot__corner media-slot__corner--te" aria-hidden="true"></span>
      <span class="media-slot__corner media-slot__corner--bs" aria-hidden="true"></span>
      <span class="media-slot__corner media-slot__corner--be" aria-hidden="true"></span>
      ${hasImg ? `<img class="media-slot__img" src="${esc(safeSrc)}" alt="${esc(alt || label)}" loading="lazy" decoding="async">` : ""}
      <div class="media-slot__placeholder">
        <span class="media-slot__icon">${icon("frame")}</span>
        <span class="media-slot__label">${esc(label)}</span>
      </div>
    </div>
  `;
}

export async function loadContent() {
  let remote = null;
  try {
    const res = await fetch(siteUrl("/data/content.json"), { cache: "no-cache" });
    if (res.ok) remote = await res.json();
  } catch (err) {
    console.warn("Could not fetch data/content.json", err);
  }

  try {
    const previewRaw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (previewRaw) {
      const parsed = JSON.parse(previewRaw);
      if (parsed && parsed.meta) return parsed;
    }
  } catch {
    // Ignore invalid storage
  }

  return remote;
}

/* Shared Chrome: Header, Mobile Drawer, Footer, Mobile Bar, FAB WhatsApp, Fixed Side Tab
   ========================================================================== */

export function mountSharedChrome(data, currentPageId) {
  const waDefault = buildWhatsAppUrl(data.contact.whatsappNumber, data.contact.whatsappDefaultMessage);
  const telHref = `tel:${data.contact.phoneHref}`;

  // 1. Header
  const headerEl = document.getElementById("site-header");
  if (headerEl) {
    const navLinksHtml = data.navigation
      .map(
        (item) =>
          `<a class="desktop-nav__link" href="${esc(siteUrl(item.href))}" ${item.id === currentPageId ? 'aria-current="page"' : ""}>${esc(item.label)}</a>`
      )
      .join("");

    headerEl.innerHTML = `
      <div class="container site-header__inner">
        <a class="brand-mark" href="${esc(siteUrl("/"))}" aria-label="${esc(data.meta.brandAr)} — الرئيسية">
          <span class="brand-mark__emblem" aria-hidden="true"><span></span></span>
          <span class="brand-mark__text">
            <span class="brand-mark__ar">${esc(data.meta.brandAr)}</span>
            <span class="brand-mark__en">${esc(data.meta.brandEn)}</span>
          </span>
        </a>
        <nav class="desktop-nav" aria-label="التنقل الرئيسي">${navLinksHtml}</nav>
        <div class="header-actions">
          <a class="btn btn--primary header-cta" href="${esc(waDefault)}" target="_blank" rel="noopener">
            ${icon("whatsapp")}
            <span>${esc(data.fixedElements.stickyQuoteLabel)}</span>
          </a>
          <button class="menu-toggle" type="button" id="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer" aria-label="فتح القائمة">
            <span class="menu-toggle__line"></span>
            <span class="menu-toggle__line"></span>
          </button>
        </div>
      </div>
    `;
  }

  // 2. Mobile Drawer
  let drawer = document.getElementById("mobile-drawer");
  if (!drawer) {
    drawer = document.createElement("div");
    drawer.id = "mobile-drawer";
    drawer.className = "mobile-drawer";
    drawer.setAttribute("aria-hidden", "true");
    document.body.appendChild(drawer);
  }

  drawer.innerHTML = `
    <button class="mobile-drawer__close" type="button" id="drawer-close" aria-label="إغلاق القائمة">${icon("close")}</button>
    <nav class="mobile-drawer__nav" aria-label="قائمة الجوال">
      ${data.navigation
        .map(
          (item) => `
        <a class="mobile-drawer__link" href="${esc(siteUrl(item.href))}" ${item.id === currentPageId ? 'aria-current="page"' : ""}>
          <span>${esc(item.label)}</span>
          ${icon("arrowLeft")}
        </a>`
        )
        .join("")}
    </nav>
    <div class="mobile-drawer__footer">
      <a class="btn btn--primary btn--full" href="${esc(waDefault)}" target="_blank" rel="noopener">
        ${icon("whatsapp")}
        <span>${esc(data.fixedElements.stickyQuoteLabel)}</span>
      </a>
      <a class="btn btn--secondary btn--full" href="${esc(telHref)}">
        ${icon("phone")}
        <span>${esc(data.fixedElements.stickyCallLabel)}: <span class="ltr-num">${esc(data.contact.phoneDisplay)}</span></span>
      </a>
    </div>
  `;

  setupDrawer();

  // 3. Footer
  const footerEl = document.getElementById("site-footer");
  if (footerEl) {
    const yearAr = new Intl.NumberFormat("ar-EG", { useGrouping: false }).format(new Date().getFullYear());
    footerEl.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <a class="brand-mark" href="${esc(siteUrl("/"))}">
              <span class="brand-mark__emblem" aria-hidden="true"><span></span></span>
              <span class="brand-mark__text">
                <span class="brand-mark__ar">${esc(data.meta.brandAr)}</span>
                <span class="brand-mark__en">${esc(data.meta.brandEn)}</span>
              </span>
            </a>
            <p class="footer-brand__desc">${esc(data.footer.description)}</p>
          </div>

          <div>
            <h3 class="footer-col__title">الصفحات</h3>
            <ul class="footer-links">
              ${data.navigation.map((item) => `<li><a href="${esc(siteUrl(item.href))}">${esc(item.label)}</a></li>`).join("")}
            </ul>
          </div>

          <div>
            <h3 class="footer-col__title">مواعيد العمل والتغطية</h3>
            <div class="footer-links">
              <span class="footer-meta-item">${esc(data.contact.hours)}</span>
              <span class="footer-meta-item">${esc(data.contact.regionsSummary)}</span>
            </div>
          </div>

          <div>
            <h3 class="footer-col__title">التواصل</h3>
            <div class="footer-links">
              <a href="${esc(telHref)}">${icon("phone")} <span class="ltr-num">${esc(data.contact.phoneDisplay)}</span></a>
              <a href="${esc(waDefault)}" target="_blank" rel="noopener">${icon("whatsapp")} <span>واتساب مباشر</span></a>
              ${data.contact.email ? `<a href="mailto:${esc(data.contact.email)}"><span class="ltr-num">${esc(data.contact.email)}</span></a>` : ""}
            </div>
            <div class="footer-socials">
              ${(data.contact.socials || [])
                .map(
                  (s) => `
                <a class="social-btn" href="${esc(sanitizeUrl(s.url) || "#")}" target="_blank" rel="noopener" aria-label="${esc(s.label)}">
                  ${icon(s.id)}
                </a>`
                )
                .join("")}
              <a class="social-btn" href="${esc(waDefault)}" target="_blank" rel="noopener" aria-label="واتساب">
                ${icon("whatsapp")}
              </a>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© ${yearAr} ${esc(data.footer.copyright)}</span>
          <a class="footer-admin-link" href="${esc(siteUrl("/admin/"))}">إدارة المحتوى</a>
        </div>
      </div>
    `;
  }

  // 4. Fixed Elements on Public Pages Only (skip on /admin)
  if (currentPageId !== "admin") {
    mountFixedElements(data, currentPageId, waDefault, telHref);
  }
}

function mountFixedElements(data, currentPageId, waDefault, telHref) {
  let fixedRoot = document.getElementById("fixed-elements-root");
  if (!fixedRoot) {
    fixedRoot = document.createElement("div");
    fixedRoot.id = "fixed-elements-root";
    document.body.appendChild(fixedRoot);
  }

  const finishingTarget = currentPageId === "finishing" ? "#finishing-quote" : siteUrl("/finishing/");

  fixedRoot.innerHTML = `
    <a class="finishing-tab" href="${esc(finishingTarget)}" aria-label="${esc(data.fixedElements.finishingTabAria)}">
      <span>${esc(data.fixedElements.finishingTabLabel)}</span>
    </a>

    <a class="fab-whatsapp" href="${esc(waDefault)}" target="_blank" rel="noopener" aria-label="${esc(data.fixedElements.floatingWhatsappAria)}">
      ${icon("whatsapp")}
    </a>

    <div class="mobile-bar" role="region" aria-label="إجراءات سريعة">
      <a class="btn btn--primary" href="${esc(waDefault)}" target="_blank" rel="noopener">
        ${icon("whatsapp")}
        <span>${esc(data.fixedElements.stickyQuoteLabel)}</span>
      </a>
      <a class="btn btn--secondary" href="${esc(telHref)}">
        ${icon("phone")}
        <span>${esc(data.fixedElements.stickyCallLabel)}</span>
      </a>
      <a class="mobile-bar__finishing" href="${esc(finishingTarget)}" aria-label="${esc(data.fixedElements.finishingTabAria)}">
        ${icon("spark")}
      </a>
    </div>
  `;
}

function setupDrawer() {
  const toggle = document.getElementById("menu-toggle");
  const closeBtn = document.getElementById("drawer-close");
  const drawer = document.getElementById("mobile-drawer");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!isOpen);
  });

  closeBtn?.addEventListener("click", () => setOpen(false));

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

/* Shared Section Renderers
   ========================================================================== */

export function renderPackagesCards(container, data) {
  if (!container) return;
  container.innerHTML = data.packages.tiers
    .map((tier) => {
      const priceText = formatPriceAr(tier.price, tier.priceLabel || data.meta.priceFallback, data.meta.currency);
      const msg = `السلام عليكم فريق ذوق، أرغب في الاستفسار عن ${tier.name}.`;
      const waHref = buildWhatsAppUrl(data.contact.whatsappNumber, msg);
      return `
        <article class="card package-card ${tier.highlighted ? "package-card--featured" : ""} reveal">
          <div class="package-card__head">
            <h3 class="package-card__name">${esc(tier.name)}</h3>
            ${tier.badge ? `<span class="package-badge">${esc(tier.badge)}</span>` : ""}
          </div>
          <p class="package-card__subtitle">${esc(tier.subtitle)}</p>
          <div class="package-card__price-box">
            <span class="package-card__price">${esc(priceText)}</span>
            ${tier.durationHint ? `<span class="package-card__duration">${esc(tier.durationHint)}</span>` : ""}
          </div>
          <ul class="check-list">
            ${(tier.included || [])
              .map((line) => `<li><span class="check-list__mark">${icon("check")}</span><span>${esc(line)}</span></li>`)
              .join("")}
          </ul>
          <div class="package-card__cta">
            <a class="btn ${tier.highlighted ? "btn--primary" : "btn--secondary"} btn--full" href="${esc(waHref)}" target="_blank" rel="noopener">
              ${icon("whatsapp")}
              <span>${esc(tier.ctaLabel || "اطلب الباقة")}</span>
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

export function renderFaqAccordion(container, items) {
  if (!container) return;
  container.innerHTML = (items || [])
    .map(
      (item, idx) => `
      <div class="faq-item">
        <h3>
          <button class="faq-trigger" type="button" aria-expanded="${idx === 0 ? "true" : "false"}" aria-controls="faq-panel-${idx}">
            <span>${esc(item.question)}</span>
            <span class="faq-icon" aria-hidden="true">${icon("plus")}</span>
          </button>
        </h3>
        <div class="faq-panel ${idx === 0 ? "is-open" : ""}" id="faq-panel-${idx}">
          <div class="faq-panel__inner">
            <p class="faq-panel__body">${esc(item.answer)}</p>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!expanded));
      panel?.classList.toggle("is-open", !expanded);
    });
  });
}

export function renderAreasSection(container, data) {
  if (!container) return;
  const safeMapImg = data.areas.mapImage ? siteUrl(sanitizeUrl(data.areas.mapImage)) : "";
  container.innerHTML = `
    <div class="areas-lists">
      ${data.areas.regions
        .map(
          (region) => `
        <article class="card reveal">
          <h3 class="region-card__title">${esc(region.name)}</h3>
          <p class="region-card__note">${esc(region.note)}</p>
          <ul class="area-chips">
            ${region.places.map((p) => `<li class="area-chip">${esc(p)}</li>`).join("")}
          </ul>
        </article>
      `
        )
        .join("")}
    </div>
    <div class="map-placeholder reveal" aria-label="خريطة مناطق التغطية">
      ${
        safeMapImg
          ? `<img class="media-slot__img" src="${esc(safeMapImg)}" alt="خريطة تغطية ذوق في الساحل الشمالي والقاهرة" loading="lazy" decoding="async">`
          : `
      <svg class="map-placeholder__svg" viewBox="0 0 420 230" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="routeGold" x1="80" y1="54" x2="310" y2="178" gradientUnits="userSpaceOnUse">
            <stop stop-color="#DFC48C"/>
            <stop offset="1" stop-color="#C9A96E" stop-opacity="0.45"/>
          </linearGradient>
        </defs>
        <path d="M12 68C68 58 122 44 185 48C248 52 315 62 408 42" stroke="#C9A96E" stroke-opacity="0.22" stroke-width="1"/>
        <path d="M12 80C76 70 132 58 192 62C258 66 322 74 408 58" stroke="#C9A96E" stroke-opacity="0.1" stroke-width="1"/>
        <path d="M92 62C155 74 225 112 292 168" stroke="url(#routeGold)" stroke-width="1.3" stroke-dasharray="4 5"/>
        <circle cx="92" cy="62" r="24" stroke="#C9A96E" stroke-opacity="0.22" stroke-width="1"/>
        <circle cx="92" cy="62" r="5" fill="#C9A96E"/>
        <text x="92" y="104" text-anchor="middle" fill="#F4F1EA" font-family="Tajawal, sans-serif" font-size="13" font-weight="700">الساحل الشمالي</text>
        <circle cx="292" cy="168" r="28" stroke="#C9A96E" stroke-opacity="0.22" stroke-width="1"/>
        <circle cx="292" cy="168" r="5" fill="#C9A96E"/>
        <text x="292" y="212" text-anchor="middle" fill="#F4F1EA" font-family="Tajawal, sans-serif" font-size="13" font-weight="700">القاهرة الكبرى</text>
      </svg>
      <div class="map-placeholder__caption">
        <span>${esc(data.areas.mapSlotLabel)}</span>
        <span class="num-tag">الساحل · القاهرة</span>
      </div>`
      }
    </div>
  `;
}

export function renderFinishingBanner(container, data) {
  if (!container) return;
  const b = data.finishingBanner;
  container.innerHTML = `
    <div class="finishing-banner reveal">
      <div class="finishing-banner__content">
        <span class="eyebrow">${esc(b.eyebrow)}</span>
        <h2 class="finishing-banner__title">${esc(b.title)}</h2>
        <p class="finishing-banner__desc">${esc(b.description)}</p>
      </div>
      <div>
        <a class="btn btn--primary" href="${esc(siteUrl(b.href))}">
          <span>${esc(b.ctaLabel)}</span>
          ${icon("arrowLeft")}
        </a>
      </div>
    </div>
  `;
}

export function bindBookingForm(formEl, data, defaultServiceType = "") {
  if (!formEl) return;
  const areaSelect = formEl.querySelector('[name="area"]');
  const typeSelect = formEl.querySelector('[name="type"]');
  const dateInput = formEl.querySelector('[name="date"]');
  const feedbackEl = formEl.querySelector(".form-feedback");

  if (areaSelect && data.bookingForm.areaOptions) {
    areaSelect.innerHTML =
      `<option value="">اختر المنطقة</option>` +
      data.bookingForm.areaOptions.map((opt) => `<option value="${esc(opt)}">${esc(opt)}</option>`).join("");
  }

  if (typeSelect && data.bookingForm.typeOptions) {
    typeSelect.innerHTML = data.bookingForm.typeOptions
      .map((opt) => `<option value="${esc(opt)}" ${opt === defaultServiceType ? "selected" : ""}>${esc(opt)}</option>`)
      .join("");
  }

  if (dateInput) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.min = today;
  }

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = formEl.querySelector('[name="name"]')?.value.trim() || "";
    const phone = formEl.querySelector('[name="phone"]')?.value.trim() || "";
    const area = areaSelect?.value.trim() || "";
    const date = dateInput?.value.trim() || "";
    const type = typeSelect?.value.trim() || "";
    const notes = formEl.querySelector('[name="notes"]')?.value.trim() || "";

    if (!name || !phone || !area) {
      if (feedbackEl) {
        feedbackEl.textContent = "من فضلك أدخل الاسم، رقم الهاتف، والمنطقة لإتمام الرسالة.";
        feedbackEl.classList.add("is-error");
      }
      return;
    }

    const lines = [
      "السلام عليكم فريق ذوق، أرغب في حجز / طلب عرض سعر:",
      `• الاسم: ${name}`,
      `• الهاتف: ${phone}`,
      `• المنطقة: ${area}`,
      `• نوع الخدمة: ${type || "غير محدد"}`,
      `• التاريخ المفضل: ${date || "مرن / أقرب موعد"}`
    ];
    if (notes) lines.push(`• ملاحظات: ${notes}`);

    const url = buildWhatsAppUrl(data.contact.whatsappNumber, lines.join("\n"));

    if (feedbackEl) {
      feedbackEl.classList.remove("is-error");
      feedbackEl.innerHTML = `تم تجهيز رسالتك — <a href="${esc(url)}" target="_blank" rel="noopener" style="text-decoration: underline;">اضغط هنا إذا لم يفتح واتساب تلقائياً</a>.`;
    }

    window.open(url, "_blank", "noopener");
  });
}

/* Scroll Reveal (150–250ms physical easing, respects prefers-reduced-motion)
   ========================================================================== */

export function initRevealObserver() {
  const nodes = Array.from(document.querySelectorAll(".reveal"));
  if (!nodes.length) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    nodes.forEach((n) => n.classList.add("is-visible"));
    return;
  }

  document.documentElement.classList.add("js-enhanced");

  let queued = false;
  const check = () => {
    queued = false;
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    nodes.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return;
      // Reveal anything on screen or already scrolled past, so a section can
      // never sit there as an empty band if a scroll event is missed.
      if (rect.top < viewport * 0.94) el.classList.add("is-visible");
    });
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(check);
  };

  check();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);
  window.addEventListener("orientationchange", schedule);
  [200, 600, 1200, 2500].forEach((delay) => setTimeout(check, delay));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(check);
}


