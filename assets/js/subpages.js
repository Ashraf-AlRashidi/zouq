/* ==========================================================================
   ذوق (Zawq) — Subpages Hydrator (الباقات / التشطيبات / عننا / تواصل)
   ========================================================================== */

import {
  loadContent,
  mountSharedChrome,
  renderPackagesCards,
  renderFaqAccordion,
  renderAreasSection,
  renderFinishingBanner,
  bindBookingForm,
  initRevealObserver,
  renderMediaSlot,
  buildWhatsAppUrl,
  icon,
  esc
} from "./site.js";

function hydratePackages(data) {
  const p = data.pages.packages;
  document.getElementById("page-hero-inner").innerHTML = `
    <span class="eyebrow">${esc(p.eyebrow)}</span>
    <h1 class="page-hero__title">${esc(p.title)}</h1>
    <p class="page-hero__subtitle">${esc(p.subtitle)}</p>
  `;

  renderPackagesCards(document.getElementById("packages-grid"), data);

  const compEl = document.getElementById("comparison-body");
  if (compEl) {
    const yes = `<span style="color:var(--gold);display:inline-flex;">${icon("check")}</span>`;
    const no = `<span style="color:var(--ink-muted);">—</span>`;
    compEl.innerHTML = p.comparisonRows
      .map(
        (row) => `
        <tr>
          <td>${esc(row.feature)}</td>
          <td>${row.essential ? yes : no}</td>
          <td>${row.signature ? yes : no}</td>
          <td>${row.complete ? yes : no}</td>
        </tr>`
      )
      .join("");
  }

  const addonsEl = document.getElementById("addons-list");
  if (addonsEl) {
    addonsEl.innerHTML = p.addons
      .map(
        (item) => `
        <div class="surface-item reveal">
          <span style="color:var(--gold);flex-shrink:0;">${icon("check")}</span>
          <span>${esc(item)}</span>
        </div>`
      )
      .join("");
  }

  renderFinishingBanner(document.getElementById("finishing-banner-slot"), data);
}

function hydrateFinishing(data) {
  const f = data.pages.finishing;
  const waHref = buildWhatsAppUrl(
    data.contact.whatsappNumber,
    "السلام عليكم فريق ذوق، أرغب في الاستفسار عن خدمة تنظيف ما بعد التشطيب."
  );

  document.getElementById("page-hero-inner").innerHTML = `
    <span class="eyebrow">${esc(f.eyebrow)}</span>
    <h1 class="page-hero__title">${esc(f.title)}</h1>
    <p class="page-hero__subtitle">${esc(f.subtitle)}</p>
    <div class="hero__actions" style="margin-block-start:24px;">
      <a class="btn btn--primary" href="#finishing-quote">
        <span>اطلب معاينة أو عرض سعر</span>
        ${icon("arrowLeft")}
      </a>
      <a class="btn btn--secondary" href="${esc(waHref)}" target="_blank" rel="noopener">
        ${icon("whatsapp")}
        <span>واتساب مباشر</span>
      </a>
    </div>
  `;

  // Hero finishing placeholder slot
  const heroSlot = (data.gallerySlots || []).find((s) => s.id === "slot-hero-editorial");
  const heroMedia = document.getElementById("finishing-hero-media");
  if (heroMedia && heroSlot) {
    heroMedia.innerHTML = renderMediaSlot({
      label: heroSlot.label,
      imageUrl: heroSlot.imageUrl,
      aspect: heroSlot.aspect || "16 / 10",
      alt: heroSlot.alt || ""
    });
  }

  const protocolTitleEl = document.getElementById("finishing-protocol-title");
  if (protocolTitleEl && f.protocolSubtitle) protocolTitleEl.textContent = f.protocolSubtitle;

  // Protocol steps
  const protocolEl = document.getElementById("finishing-protocol");
  if (protocolEl) {
    protocolEl.innerHTML = f.protocol
      .map(
        (step) => `
        <article class="step-card reveal">
          <span class="step-card__num">${esc(step.number)}</span>
          <div>
            <h3 class="step-card__title">${esc(step.title)}</h3>
            <p class="step-card__desc">${esc(step.description)}</p>
          </div>
        </article>`
      )
      .join("");
  }

  // Delicate surfaces
  const surfEl = document.getElementById("finishing-surfaces");
  if (surfEl) {
    surfEl.innerHTML = f.surfaces
      .map(
        (item) => `
        <div class="surface-item reveal">
          <span style="color:var(--gold);flex-shrink:0;">${icon("shield")}</span>
          <span>${esc(item)}</span>
        </div>`
      )
      .join("");
  }

  // Detail gallery slots for finishing
  const detailSlots = (data.gallerySlots || []).filter((s) => s.page === "finishing" && s.id !== "slot-hero-editorial");
  const galEl = document.getElementById("finishing-gallery");
  if (galEl) {
    galEl.innerHTML = detailSlots
      .map(
        (slot) => `
        <figure class="reveal">
          ${renderMediaSlot({ label: slot.label, imageUrl: slot.imageUrl, aspect: slot.aspect || "4 / 3", alt: slot.alt || "" })}
        </figure>`
      )
      .join("");
  }

  // Prep checklist
  const prepGrid = document.getElementById("finishing-prep-grid");
  if (prepGrid && f.prepItems) {
    prepGrid.innerHTML = f.prepItems
      .map(
        (item, idx) => `
        <article class="step-card reveal">
          <span class="step-card__num">${esc(new Intl.NumberFormat("ar-EG", { minimumIntegerDigits: 2, useGrouping: false }).format(idx + 1))}</span>
          <div>
            <h3 class="step-card__title">${esc(item.title)}</h3>
            <p class="step-card__desc">${esc(item.description)}</p>
          </div>
        </article>`
      )
      .join("");
  }

  // Scope: included vs excluded
  const scopeGrid = document.getElementById("finishing-scope-grid");
  if (scopeGrid) {
    const listHtml = (items, mark) =>
      (items || []).map((line) => `<li>${mark}<span>${esc(line)}</span></li>`).join("");
    scopeGrid.innerHTML = `
      <div class="scope-card scope-card--included reveal">
        <h3 class="scope-card__title">من ضمن الخدمة</h3>
        <ul class="scope-list">${listHtml(f.scopeIncluded, icon("check"))}</ul>
      </div>
      <div class="scope-card scope-card--excluded reveal">
        <h3 class="scope-card__title">خارج نطاق الخدمة</h3>
        <ul class="scope-list">${listHtml(f.scopeExcluded, icon("close"))}</ul>
      </div>
    `;
  }
  const scopeNote = document.getElementById("finishing-scope-note");
  if (scopeNote && f.scopeNote) scopeNote.textContent = f.scopeNote;

  renderFaqAccordion(document.getElementById("finishing-faq-list"), f.faq);

  bindBookingForm(document.getElementById("finishing-form"), data, "تنظيف بعد التشطيب");
}

function hydrateAbout(data) {
  const a = data.pages.about;
  document.getElementById("page-hero-inner").innerHTML = `
    <span class="eyebrow">${esc(a.eyebrow)}</span>
    <h1 class="page-hero__title">${esc(a.title)}</h1>
    <p class="page-hero__subtitle">${esc(a.intro)}</p>
  `;

  const aboutSlot = (data.gallerySlots || []).find((s) => s.page === "about");
  const aboutMedia = document.getElementById("about-media");
  if (aboutMedia && aboutSlot) {
    aboutMedia.innerHTML = renderMediaSlot({
      label: aboutSlot.label,
      imageUrl: aboutSlot.imageUrl,
      aspect: aboutSlot.aspect || "16 / 10"
    });
  }

  const principlesEl = document.getElementById("about-principles");
  if (principlesEl) {
    principlesEl.innerHTML = a.principles
      .map(
        (item) => `
        <article class="card reveal">
          <span class="num-tag">${esc(item.number)}</span>
          <h3 class="step-card__title" style="margin-block-start:10px;">${esc(item.title)}</h3>
          <p class="step-card__desc">${esc(item.description)}</p>
        </article>`
      )
      .join("");
  }

  renderAreasSection(document.getElementById("areas-layout"), data);
  renderFinishingBanner(document.getElementById("finishing-banner-slot"), data);
}

function hydrateContact(data) {
  const c = data.pages.contact;
  const waHref = buildWhatsAppUrl(data.contact.whatsappNumber, data.contact.whatsappDefaultMessage);

  document.getElementById("page-hero-inner").innerHTML = `
    <span class="eyebrow">${esc(c.eyebrow)}</span>
    <h1 class="page-hero__title">${esc(c.title)}</h1>
    <p class="page-hero__subtitle">${esc(c.subtitle)}</p>
  `;

  const directEl = document.getElementById("contact-direct-cards");
  if (directEl) {
    directEl.innerHTML = `
      <a class="contact-pill" href="${esc(waHref)}" target="_blank" rel="noopener">
        <span class="contact-pill__icon">${icon("whatsapp")}</span>
        <div>
          <div style="font-weight:700;">واتساب مباشر</div>
          <div style="font-size:0.85rem;color:var(--ink-muted);">الأسرع للرد وتحديد السعر والميعاد</div>
        </div>
      </a>
      <a class="contact-pill" href="tel:${esc(data.contact.phoneHref)}">
        <span class="contact-pill__icon">${icon("phone")}</span>
        <div>
          <div style="font-weight:700;">اتصال هاتفي</div>
          <div class="ltr-num" style="font-size:0.88rem;color:var(--gold-light);">${esc(data.contact.phoneDisplay)}</div>
          ${data.contact.phoneLocal ? `<div class="ltr-num" style="font-size:0.78rem;color:var(--ink-muted);">${esc(data.contact.phoneLocal)}</div>` : ""}
        </div>
      </a>
      <div class="contact-pill">
        <span class="contact-pill__icon">${icon("clock")}</span>
        <div>
          <div style="font-weight:700;">مواعيد العمل</div>
          <div style="font-size:0.85rem;color:var(--ink-muted);">${esc(data.contact.hours)}</div>
        </div>
      </div>
      <div class="contact-pill">
        <span class="contact-pill__icon">${icon("map")}</span>
        <div>
          <div style="font-weight:700;">نطاق الخدمة</div>
          <div style="font-size:0.85rem;color:var(--ink-muted);">${esc(data.contact.regionsSummary)}</div>
        </div>
      </div>
    `;
  }

  bindBookingForm(document.getElementById("contact-form"), data);
  renderAreasSection(document.getElementById("areas-layout"), data);
  renderFaqAccordion(document.getElementById("faq-list"), data.faq.items);
}

async function initSubpage() {
  const pageId = document.body.dataset.page;
  const data = await loadContent();
  if (!data) return;

  mountSharedChrome(data, pageId);

  if (pageId === "packages") hydratePackages(data);
  if (pageId === "finishing") hydrateFinishing(data);
  if (pageId === "about") hydrateAbout(data);
  if (pageId === "contact") hydrateContact(data);

  initRevealObserver();
}

initSubpage();
