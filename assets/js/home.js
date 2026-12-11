/* ==========================================================================
   ذوق (Zawq) — Home Page Hydrator & Interactive Widgets
   14 Ordered Sections + Instant Estimate Calculator + Before/After Slider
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
  formatPriceAr,
  buildWhatsAppUrl,
  renderMediaSlot,
  icon,
  esc
} from "./site.js";

function renderHero(data) {
  const waHref = buildWhatsAppUrl(data.contact.whatsappNumber, data.contact.whatsappDefaultMessage);
  const el = document.getElementById("hero-content");
  if (!el) return;
  el.innerHTML = `
    <span class="eyebrow">${esc(data.hero.eyebrow)}</span>
    <h1 class="hero__headline">${esc(data.hero.headline)}</h1>
    <p class="hero__subheadline">${esc(data.hero.subheadline)}</p>
    <div class="hero__actions">
      <a class="btn btn--primary" href="#booking">
        <span>${esc(data.hero.primaryCta)}</span>
        ${icon("arrowLeft")}
      </a>
      <a class="btn btn--secondary" href="#packages">
        <span>${esc(data.hero.secondaryCta)}</span>
      </a>
      <a class="btn btn--ghost" href="${esc(waHref)}" target="_blank" rel="noopener">
        ${icon("whatsapp")}
        <span>واتساب مباشر</span>
      </a>
    </div>
  `;
}

function renderTrustStrip(data) {
  const el = document.getElementById("trust-strip-grid");
  if (!el) return;
  el.innerHTML = data.trustStrip
    .map(
      (item) => `
      <div class="trust-item">
        <span class="trust-item__icon">${icon(item.icon)}</span>
        <span class="trust-item__label">${esc(item.label)}</span>
      </div>
    `
    )
    .join("");
}

function renderServices(data) {
  const head = document.getElementById("services-header");
  const grid = document.getElementById("services-grid");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.services.eyebrow)}</span>
      <h2 class="section-title">${esc(data.services.title)}</h2>
      <p class="section-subtitle">${esc(data.services.subtitle)}</p>
    `;
  }
  if (!grid) return;

  grid.innerHTML = data.services.items
    .map((srv) => {
      const priceText = formatPriceAr(srv.price, srv.priceLabel || data.meta.priceFallback, data.meta.currency);
      const waHref = buildWhatsAppUrl(
        data.contact.whatsappNumber,
        `السلام عليكم فريق ذوق، أرغب في طلب عرض سعر لخدمة تنظيف (${srv.name}).`
      );
      return `
        <article class="card service-card reveal">
          <div class="service-card__top">
            <div class="service-card__icon-wrap">${icon(srv.icon)}</div>
            <span class="num-tag">${esc(srv.index || "")}</span>
          </div>
          <div>
            <h3 class="service-card__title">${esc(srv.name)}</h3>
            <p class="service-card__summary">${esc(srv.summary)}</p>
          </div>
          <ul class="check-list">
            ${(srv.included || [])
              .map((line) => `<li><span class="check-list__mark">${icon("check")}</span><span>${esc(line)}</span></li>`)
              .join("")}
          </ul>
          <div class="service-card__meta">
            <div>
              <span class="meta-datum__label">المدة التقريبية</span>
              <span class="meta-datum__value">${esc(srv.duration)}</span>
            </div>
            <div>
              <span class="meta-datum__label">السعر</span>
              <span class="meta-datum__value meta-datum__value--gold">${esc(priceText)}</span>
            </div>
          </div>
          <a class="btn btn--secondary btn--full" href="${esc(waHref)}" target="_blank" rel="noopener">
            ${icon("whatsapp")}
            <span>استفسر عن خدمة ${esc(srv.name)}</span>
          </a>
        </article>
      `;
    })
    .join("");
}

function renderHowItWorks(data) {
  const head = document.getElementById("how-header");
  const grid = document.getElementById("how-steps");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.howItWorks.eyebrow)}</span>
      <h2 class="section-title">${esc(data.howItWorks.title)}</h2>
    `;
  }
  if (!grid) return;
  grid.innerHTML = data.howItWorks.steps
    .map(
      (step) => `
      <article class="step-card reveal">
        <span class="step-card__num">${esc(step.number)}</span>
        <div>
          <h3 class="step-card__title">${esc(step.title)}</h3>
          <p class="step-card__desc">${esc(step.description)}</p>
        </div>
      </article>
    `
    )
    .join("");
}

function renderEstimator(data) {
  const head = document.getElementById("estimator-header");
  const shell = document.getElementById("estimator-shell");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.estimator.eyebrow)}</span>
      <h2 class="section-title">${esc(data.estimator.title)}</h2>
      <p class="section-subtitle">${esc(data.estimator.subtitle)}</p>
    `;
  }
  if (!shell) return;

  let selectedPlace = data.estimator.placeTypes[0]?.id || "chalet";
  let selectedArea = data.estimator.areaRanges[1]?.id || data.estimator.areaRanges[0]?.id || "100to180";

  shell.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:24px;">
      <div class="estimator-group">
        <span class="estimator-label" id="est-place-label">١. نوع المكان</span>
        <div class="option-row" role="group" aria-labelledby="est-place-label" id="est-place-options">
          ${data.estimator.placeTypes
            .map(
              (p) => `
            <button class="option-pill" type="button" data-place="${esc(p.id)}" aria-pressed="${p.id === selectedPlace}">
              ${icon(p.id === "chalet" ? "chalet" : "home")}
              <span>${esc(p.label)}</span>
            </button>`
            )
            .join("")}
        </div>
      </div>

      <div class="estimator-group">
        <span class="estimator-label" id="est-area-label">٢. المساحة التقريبية</span>
        <div class="option-row" role="group" aria-labelledby="est-area-label" id="est-area-options">
          ${data.estimator.areaRanges
            .map(
              (a) => `
            <button class="option-pill" type="button" data-area="${esc(a.id)}" aria-pressed="${a.id === selectedArea}">
              <span>${esc(a.label)}</span>
            </button>`
            )
            .join("")}
        </div>
      </div>
    </div>

    <div class="estimator-result" aria-live="polite">
      <div class="estimator-result__summary" id="est-summary"></div>
      <div>
        <span class="meta-datum__label">التكلفة المبدئية</span>
        <div class="estimator-result__price" id="est-price"></div>
      </div>
      <div class="estimator-result__meta">
        <div>
          <span class="meta-datum__label">المدة التقديرية</span>
          <span class="meta-datum__value" id="est-duration"></span>
        </div>
        <div>
          <span class="meta-datum__label">المستوى المقترح</span>
          <span class="meta-datum__value" id="est-recommended"></span>
        </div>
      </div>
      <p class="estimator-result__note" id="est-note"></p>
      <a class="btn btn--primary btn--full" id="est-wa-btn" href="#" target="_blank" rel="noopener">
        ${icon("whatsapp")}
        <span>${esc(data.estimator.ctaLabel)}</span>
      </a>
    </div>
  `;

  const updateEstimate = () => {
    const placeObj = data.estimator.placeTypes.find((p) => p.id === selectedPlace) || { label: selectedPlace };
    const areaObj = data.estimator.areaRanges.find((a) => a.id === selectedArea) || { label: selectedArea };
    const cell = data.estimator.matrix?.[selectedPlace]?.[selectedArea] || {};
    const hasPrice = cell.startingPrice !== null && cell.startingPrice !== undefined && Number(cell.startingPrice) > 0;
    const priceDisplay = hasPrice
      ? formatPriceAr(cell.startingPrice, data.estimator.unpricedLabel, data.meta.currency)
      : data.estimator.unpricedLabel;

    shell.querySelector("#est-summary").textContent = `${placeObj.label} · ${areaObj.label}`;
    shell.querySelector("#est-price").textContent = priceDisplay;
    shell.querySelector("#est-duration").textContent = cell.duration || "يُحدد عند التأكيد";
    shell.querySelector("#est-recommended").textContent = cell.recommended || "باقة ذوق المتكاملة";
    shell.querySelector("#est-note").textContent = hasPrice ? data.estimator.pricedNote : data.estimator.unpricedNote;

    const msgLines = [
      "السلام عليكم فريق ذوق، أرغب في عرض سعر بناءً على التقدير المبدئي:",
      `• نوع المكان: ${placeObj.label}`,
      `• المساحة التقريبية: ${areaObj.label}`
    ];
    if (hasPrice) msgLines.push(`• السعر المبدئي الظاهر: ${priceDisplay}`);

    shell.querySelector("#est-wa-btn").href = buildWhatsAppUrl(data.contact.whatsappNumber, msgLines.join("\n"));
  };

  shell.querySelectorAll("[data-place]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPlace = btn.dataset.place;
      shell.querySelectorAll("[data-place]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      updateEstimate();
    });
  });

  shell.querySelectorAll("[data-area]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedArea = btn.dataset.area;
      shell.querySelectorAll("[data-area]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      updateEstimate();
    });
  });

  updateEstimate();
}

function renderBeforeAfter(data) {
  const head = document.getElementById("ba-header");
  const container = document.getElementById("ba-widget");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.beforeAfter.eyebrow)}</span>
      <h2 class="section-title">${esc(data.beforeAfter.title)}</h2>
    `;
  }
  if (!container) return;

  const slots = data.beforeAfter.slots || [];
  const hasRealPhotos = slots.some((s) => s.beforeImage || s.afterImage);

  // The comparison only appears once real before/after photos are added through
  // the admin panel. Until then the section (and its divider) stay hidden so the
  // page never shows empty frames or stock imagery posing as our own work.
  if (!hasRealPhotos) {
    const section = document.getElementById("before-after");
    if (section) {
      const divider = section.previousElementSibling;
      if (divider && divider.classList.contains("section-divider")) divider.hidden = true;
      section.hidden = true;
    }
    return;
  }

  let activeIndex = 0;

  const paint = () => {
    const slot = slots[activeIndex] || {
      title: "قبل وبعد التنظيف",
      beforeLabel: "قبل التنظيف",
      afterLabel: "بعد التنظيف",
      beforePlaceholder: "مساحة مخصصة لصورة قبل التنظيف · ٤:٣",
      afterPlaceholder: "مساحة مخصصة لصورة بعد التنظيف · ٤:٣",
      beforeImage: "",
      afterImage: ""
    };

    container.innerHTML = `
      ${
        slots.length > 1
          ? `<div class="ba-controls" role="tablist" aria-label="نماذج قبل وبعد">
              ${slots
                .map(
                  (s, i) => `
                <button class="ba-tab" type="button" role="tab" data-ba-idx="${i}" aria-selected="${i === activeIndex}">
                  ${esc(s.title)}
                </button>`
                )
                .join("")}
            </div>`
          : ""
      }

      <div class="ba-frame" id="ba-frame" style="--ba-pos: 50%;">
        <div class="ba-layer ba-layer--before">
          ${renderMediaSlot({
            label: slot.beforePlaceholder || "مساحة مخصصة لصورة قبل التنظيف",
            imageUrl: slot.beforeImage,
            aspect: "4 / 3",
            alt: `${slot.title} — ${slot.beforeLabel}`
          })}
        </div>
        <div class="ba-layer ba-layer--after">
          ${renderMediaSlot({
            label: slot.afterPlaceholder || "مساحة مخصصة لصورة بعد التنظيف",
            imageUrl: slot.afterImage,
            aspect: "4 / 3",
            alt: `${slot.title} — ${slot.afterLabel}`
          })}
        </div>
        <span class="ba-pill ba-pill--before">${esc(slot.beforeLabel || "قبل التنظيف")}</span>
        <span class="ba-pill ba-pill--after">${esc(slot.afterLabel || "بعد التنظيف")}</span>
        <div class="ba-divider" aria-hidden="true">
          <div class="ba-handle">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>
            </svg>
          </div>
        </div>
        <input class="ba-range" id="ba-range" type="range" min="8" max="92" value="50" aria-label="مؤشر المقارنة بين قبل وبعد التنظيف">
      </div>

      <div class="ba-caption">
        <p class="ba-caption__main">${esc(data.beforeAfter.notice)}</p>
        <p class="ba-caption__sub">${esc(data.beforeAfter.subnotice)}</p>
      </div>
    `;

    const frame = container.querySelector("#ba-frame");
    const range = container.querySelector("#ba-range");
    range?.addEventListener("input", () => {
      frame.style.setProperty("--ba-pos", `${range.value}%`);
    });

    container.querySelectorAll("[data-ba-idx]").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeIndex = Number(tab.dataset.baIdx);
        paint();
      });
    });
  };

  paint();
}

function renderEditorial(data) {
  const head = document.getElementById("editorial-header");
  const grid = document.getElementById("editorial-grid");
  const note = document.getElementById("editorial-note");
  if (!data.editorial) return;
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.editorial.eyebrow)}</span>
      <h2 class="section-title">${esc(data.editorial.title)}</h2>
      <p class="section-subtitle">${esc(data.editorial.subtitle)}</p>
    `;
  }
  if (grid) {
    grid.innerHTML = (data.editorial.items || [])
      .map(
        (item) => `
      <figure class="editorial-card reveal">
        ${renderMediaSlot({ label: item.title, imageUrl: item.image, aspect: "4 / 3", alt: item.alt })}
        <figcaption class="editorial-card__body">
          <span class="editorial-card__title">${esc(item.title)}</span>
          <span class="editorial-card__caption">${esc(item.caption)}</span>
        </figcaption>
      </figure>`
      )
      .join("");
  }
  if (note) note.textContent = data.editorial.note || "";
}

function renderWhyUs(data) {
  const head = document.getElementById("why-header");
  const grid = document.getElementById("why-grid");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.whyUs.eyebrow)}</span>
      <h2 class="section-title">${esc(data.whyUs.title)}</h2>
    `;
  }
  if (!grid) return;
  grid.innerHTML = data.whyUs.points
    .map(
      (pt) => `
      <article class="card why-card reveal">
        <div class="why-card__icon">${icon(pt.icon)}</div>
        <div>
          <h3 class="why-card__title">${esc(pt.title)}</h3>
          <p class="why-card__desc">${esc(pt.description)}</p>
        </div>
      </article>
    `
    )
    .join("");
}

function renderReviews(data) {
  const head = document.getElementById("reviews-header");
  const grid = document.getElementById("reviews-grid");
  if (head) {
    head.innerHTML = `
      <span class="eyebrow">${esc(data.reviews.eyebrow)}</span>
      <h2 class="section-title">${esc(data.reviews.title)}</h2>
    `;
  }
  if (!grid) return;

  const realItems = Array.isArray(data.reviews.items) ? data.reviews.items : [];
  if (realItems.length > 0) {
    grid.innerHTML = realItems
      .map(
        (r) => `
        <article class="card reveal">
          <div class="review-slot__quote-mark" aria-hidden="true">“</div>
          <p style="margin-block:12px;color:var(--ink-secondary);">${esc(r.text)}</p>
          <div style="font-weight:700;font-size:0.9rem;color:var(--gold-light);">${esc(r.author)}</div>
        </article>
      `
      )
      .join("");
    return;
  }

  // No real reviews yet: say so plainly instead of showing empty rating cards.
  grid.innerHTML = `
    <article class="card reveal review-honest">
      <div class="review-slot__quote-mark" aria-hidden="true">“</div>
      <p class="review-honest__title">${esc(data.reviews.placeholderHeading)}</p>
      <p class="review-honest__sub">${esc(data.reviews.placeholderSub)}</p>
    </article>
  `;
}

function renderBookingAside(data) {
  const aside = document.getElementById("booking-aside");
  if (!aside) return;
  const waHref = buildWhatsAppUrl(data.contact.whatsappNumber, data.contact.whatsappDefaultMessage);
  aside.innerHTML = `
    <div class="card">
      <h3 style="font-size:1.1rem;margin-block-end:14px;">تواصل مباشر وسريع</h3>
      <div class="contact-pill-list">
        <a class="contact-pill" href="${esc(waHref)}" target="_blank" rel="noopener">
          <span class="contact-pill__icon">${icon("whatsapp")}</span>
          <div>
            <div style="font-weight:700;font-size:0.95rem;">واتساب</div>
            <div style="font-size:0.84rem;color:var(--ink-muted);">رد سريع وتأكيد المواعيد</div>
          </div>
        </a>
        <a class="contact-pill" href="tel:${esc(data.contact.phoneHref)}">
          <span class="contact-pill__icon">${icon("phone")}</span>
          <div>
            <div style="font-weight:700;font-size:0.95rem;">اتصال هاتفي</div>
            <div class="ltr-num" style="font-size:0.86rem;color:var(--gold-light);">${esc(data.contact.phoneDisplay)}</div>
          </div>
        </a>
        <div class="contact-pill">
          <span class="contact-pill__icon">${icon("clock")}</span>
          <div>
            <div style="font-weight:700;font-size:0.95rem;">ساعات العمل</div>
            <div style="font-size:0.84rem;color:var(--ink-muted);">${esc(data.contact.hours)}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function initHome() {
  const data = await loadContent();
  if (!data) return;

  mountSharedChrome(data, "home");
  renderHero(data);
  renderTrustStrip(data);
  renderServices(data);
  renderEditorial(data);

  const pkgHead = document.getElementById("packages-header");
  if (pkgHead) {
    pkgHead.innerHTML = `
      <span class="eyebrow">${esc(data.packages.eyebrow)}</span>
      <h2 class="section-title">${esc(data.packages.title)}</h2>
      <p class="section-subtitle">${esc(data.packages.subtitle)}</p>
    `;
  }
  renderPackagesCards(document.getElementById("packages-grid"), data);

  renderHowItWorks(data);
  renderEstimator(data);
  renderBeforeAfter(data);
  renderWhyUs(data);
  renderReviews(data);

  const areasHead = document.getElementById("areas-header");
  if (areasHead) {
    areasHead.innerHTML = `
      <span class="eyebrow">${esc(data.areas.eyebrow)}</span>
      <h2 class="section-title">${esc(data.areas.title)}</h2>
      <p class="section-subtitle">${esc(data.areas.subtitle)}</p>
    `;
  }
  renderAreasSection(document.getElementById("areas-layout"), data);

  const faqHead = document.getElementById("faq-header");
  if (faqHead) {
    faqHead.innerHTML = `
      <span class="eyebrow">${esc(data.faq.eyebrow)}</span>
      <h2 class="section-title">${esc(data.faq.title)}</h2>
    `;
  }
  renderFaqAccordion(document.getElementById("faq-list"), data.faq.items);

  renderFinishingBanner(document.getElementById("finishing-banner-slot"), data);

  const bookHead = document.getElementById("booking-header");
  if (bookHead) {
    bookHead.innerHTML = `
      <span class="eyebrow">${esc(data.bookingForm.eyebrow)}</span>
      <h2 class="section-title">${esc(data.bookingForm.title)}</h2>
      <p class="section-subtitle">${esc(data.bookingForm.subtitle)}</p>
    `;
  }
  bindBookingForm(document.getElementById("booking-form"), data);
  renderBookingAside(data);

  initRevealObserver();
}

initHome();
