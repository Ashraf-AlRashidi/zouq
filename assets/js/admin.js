/* ==========================================================================
   ذوق (Zawq) — Admin content editor
   Edits packages, prices, estimator matrix, gallery & before/after slots,
   contact details and the admin screen-lock password.
   Publishing: commits data/content.json (and uploaded images) to GitHub
   through the REST API with a fine-grained token the owner pastes in.
   Fallback: download content.json and commit it by hand.
   ========================================================================== */

import { loadContent, mountSharedChrome, PREVIEW_STORAGE_KEY, esc, siteUrl } from "./site.js";

const SESSION_KEY = "zawq_admin_session_pass_v1";

/* Pure-JS SHA-256 fallback so login works over HTTP LAN preview on phones */
function sha256Fallback(str) {
  const utf8 = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = utf8.length * 8;
  const paddedLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(utf8);
  buf[utf8.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const rotr = (n, x) => (x >>> n) | (x << (32 - n));
  const W = new Uint32Array(64);
  for (let i = 0; i < paddedLen; i += 64) {
    for (let t = 0; t < 16; t++) W[t] = view.getUint32(i + t * 4, false);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, "0")).join("");
}

async function hashPassword(plain) {
  if (window.crypto?.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return sha256Fallback(plain);
}

let state = null;
let activePassword = "";

/* --------------------------------------------------------------------------
   GitHub persistence layer
   The site is static (GitHub Pages), so "saving" means committing
   data/content.json (and any uploaded image) through the GitHub REST API
   using a fine-grained token the owner pastes in. The token lives only in
   sessionStorage for this tab and is never written into the repo.
   -------------------------------------------------------------------------- */

const GH_TOKEN_KEY = "zawq_gh_token_v1";
const GH_REPO_KEY = "zawq_gh_repo_v1";

function ghConfig() {
  const val = (id, fallback) => document.getElementById(id)?.value.trim() || fallback;
  return {
    token: val("gh-token", sessionStorage.getItem(GH_TOKEN_KEY) || ""),
    owner: val("gh-owner", "Ashraf-AlRashidi"),
    repo: val("gh-repo", "zouq"),
    branch: val("gh-branch", "main")
  };
}

function setGhBadge(text, tone = "idle") {
  const el = document.getElementById("github-badge");
  if (!el) return;
  el.textContent = text;
  el.dataset.tone = tone;
}

async function ghFetch(path, { method = "GET", body, token } = {}) {
  const cfg = ghConfig();
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token || cfg.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(ghErrorMessage(res.status, data));
    err.status = res.status;
    throw err;
  }
  return data;
}

function ghErrorMessage(status, data) {
  if (status === 401) return "التوكن غير صحيح أو منتهي. اطلب توكن جديد من GitHub.";
  if (status === 403) return "GitHub رفض الطلب. اتأكد إن التوكن فيه صلاحية Contents: Read and write على المستودع ده.";
  if (status === 404) return "المستودع أو الملف مش موجود، أو التوكن مش عنده وصول ليه. راجع اسم المستخدم والمستودع والصلاحيات.";
  if (status === 409 || status === 422) return "الملف اتعدل من مكان تاني في نفس اللحظة. اضغط «حفظ» تاني بعد ما تعمل تحديث للصفحة.";
  return (data && data.message) || `GitHub رجع خطأ رقم ${status}.`;
}

function b64EncodeUnicode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function b64DecodeUnicode(b64) {
  const binary = atob(String(b64).replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function ghGetFile(path) {
  const cfg = ghConfig();
  return ghFetch(`/repos/${cfg.owner}/${cfg.repo}/contents/${path}?ref=${encodeURIComponent(cfg.branch)}`);
}

async function ghPutFile(path, base64Content, message, sha) {
  const cfg = ghConfig();
  return ghFetch(`/repos/${cfg.owner}/${cfg.repo}/contents/${path}`, {
    method: "PUT",
    body: {
      message,
      content: base64Content,
      branch: cfg.branch,
      ...(sha ? { sha } : {})
    }
  });
}

async function testGitHubConnection() {
  const cfg = ghConfig();
  if (!cfg.token) {
    setGhBadge("محتاج توكن", "error");
    setStatus("الصق توكن GitHub الأول عشان نقدر نحفظ على الموقع.", true);
    return false;
  }
  setGhBadge("بنجرب الاتصال…", "busy");
  try {
    const repo = await ghFetch(`/repos/${cfg.owner}/${cfg.repo}`);
    const file = await ghGetFile("data/content.json");
    sessionStorage.setItem(GH_TOKEN_KEY, cfg.token);
    sessionStorage.setItem(GH_REPO_KEY, JSON.stringify({ owner: cfg.owner, repo: cfg.repo, branch: cfg.branch }));
    setGhBadge(`متصل · ${repo.full_name}`, "ok");
    setStatus(`الاتصال ناجح. آخر تحديث للمحتوى على GitHub: ${new Date(file.commit?.commit?.committer?.date || file.commit?.committer?.date || Date.now()).toLocaleString("ar-EG")}`);
    return true;
  } catch (err) {
    setGhBadge("فشل الاتصال", "error");
    setStatus(err.message, true);
    return false;
  }
}

/* Downscale + convert an image in the browser before committing it. */
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  const maxWidth = 1400;
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) throw new Error("تعذر تجهيز الصورة في المتصفح. جرّب صورة بصيغة JPG أو PNG.");
  return blob;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));
    reader.readAsDataURL(blob);
  });
}

async function uploadImage(file, slotLabel) {
  const cfg = ghConfig();
  if (!cfg.token) throw new Error("الصق توكن GitHub الأول عشان نقدر نرفع الصور.");
  const blob = await prepareImage(file);
  const base = (slotLabel || "photo")
    .toString()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "photo";
  const path = `assets/images/${base}-${Date.now()}.webp`;
  await ghPutFile(path, await blobToBase64(blob), `إضافة صورة: ${slotLabel || path}`);
  return `/${path}`;
}

function setStatus(message, isError = false) {
  const el = document.getElementById("admin-status");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  el.classList.toggle("is-error", isError);
}

function parseOptionalPrice(val) {
  const cleaned = String(val ?? "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/* Panel 1: Packages CRUD */
function renderPackagesPanel() {
  const panel = document.getElementById("panel-packages");
  panel.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <h2 style="font-size:1.25rem;">الباقات (${state.packages.tiers.length})</h2>
      <button class="btn btn--secondary" type="button" id="btn-add-package">+ إضافة باقة جديدة</button>
    </div>
    ${state.packages.tiers
      .map(
        (tier, idx) => `
      <div class="admin-item-card" data-pkg-idx="${idx}">
        <div class="admin-item-card__head">
          <strong style="color:var(--gold-light);">${esc(tier.name || `باقة ${idx + 1}`)}</strong>
          <button class="btn btn--ghost" type="button" data-del-pkg="${idx}" style="color:var(--danger);">حذف</button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label class="field__label">اسم الباقة</label>
            <input class="field__input" data-pkg-field="name" value="${esc(tier.name)}">
          </div>
          <div class="field">
            <label class="field__label">شارة مميزة (اختياري)</label>
            <input class="field__input" data-pkg-field="badge" value="${esc(tier.badge || "")}" placeholder="مثال: الأكثر طلباً">
          </div>
          <div class="field">
            <label class="field__label">السعر بالجنيه (اتركه فارغاً لـ «حسب المساحة»)</label>
            <input class="field__input" type="number" min="0" dir="ltr" data-pkg-field="price" value="${tier.price ?? ""}" placeholder="حسب المساحة">
          </div>
          <div class="field">
            <label class="field__label">المدة التقديرية</label>
            <input class="field__input" data-pkg-field="durationHint" value="${esc(tier.durationHint || "")}">
          </div>
          <div class="field field--full">
            <label class="field__label">الوصف القصير</label>
            <input class="field__input" data-pkg-field="subtitle" value="${esc(tier.subtitle || "")}">
          </div>
          <div class="field field--full">
            <label class="field__label">ما تشمله الباقة (بند في كل سطر)</label>
            <textarea class="field__textarea" data-pkg-field="included">${esc((tier.included || []).join("\n"))}</textarea>
          </div>
          <div class="field">
            <label class="field__label">نص زر الطلب</label>
            <input class="field__input" data-pkg-field="ctaLabel" value="${esc(tier.ctaLabel || "")}">
          </div>
          <div class="field" style="justify-content:flex-end;">
            <label style="display:inline-flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;">
              <input type="checkbox" data-pkg-field="highlighted" ${tier.highlighted ? "checked" : ""}>
              <span>تمييز هذه الباقة باللون الذهبي</span>
            </label>
          </div>
        </div>
      </div>`
      )
      .join("")}
  `;

  panel.querySelector("#btn-add-package").addEventListener("click", () => {
    state.packages.tiers.push({
      id: `pkg-${Date.now()}`,
      name: "باقة جديدة",
      subtitle: "وصف قصير للباقة.",
      badge: "",
      highlighted: false,
      price: null,
      priceLabel: "حسب المساحة",
      durationHint: "٣ – ٥ ساعات",
      included: ["البند الأول", "البند الثاني"],
      ctaLabel: "اطلب الباقة"
    });
    renderPackagesPanel();
  });

  panel.querySelectorAll("[data-del-pkg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.packages.tiers.splice(Number(btn.dataset.delPkg), 1);
      renderPackagesPanel();
    });
  });

  panel.querySelectorAll("[data-pkg-idx]").forEach((card) => {
    const idx = Number(card.dataset.pkgIdx);
    card.querySelectorAll("[data-pkg-field]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.pkgField;
        const tier = state.packages.tiers[idx];
        if (key === "highlighted") tier.highlighted = input.checked;
        else if (key === "price") tier.price = parseOptionalPrice(input.value);
        else if (key === "included") tier.included = input.value.split("\n").map((s) => s.trim()).filter(Boolean);
        else tier[key] = input.value;
      });
    });
  });
}

/* Panel 2: Services & Instant Estimator Prices */
function renderPricingPanel() {
  const panel = document.getElementById("panel-pricing");
  const places = state.estimator.placeTypes;
  const areas = state.estimator.areaRanges;

  panel.innerHTML = `
    <h2 style="font-size:1.25rem;">أسعار وتفاصيل الخدمات الأربع</h2>
    ${state.services.items
      .map(
        (srv, idx) => `
      <div class="admin-item-card" data-srv-idx="${idx}">
        <strong style="color:var(--gold-light);">${esc(srv.name)}</strong>
        <div class="form-grid">
          <div class="field">
            <label class="field__label">اسم الخدمة</label>
            <input class="field__input" data-srv-field="name" value="${esc(srv.name)}">
          </div>
          <div class="field">
            <label class="field__label">المدة التقريبية</label>
            <input class="field__input" data-srv-field="duration" value="${esc(srv.duration)}">
          </div>
          <div class="field">
            <label class="field__label">السعر بالجنيه (فارغ = حسب المساحة)</label>
            <input class="field__input" type="number" min="0" dir="ltr" data-srv-field="price" value="${srv.price ?? ""}" placeholder="حسب المساحة">
          </div>
          <div class="field">
            <label class="field__label">النص البديل للسعر</label>
            <input class="field__input" data-srv-field="priceLabel" value="${esc(srv.priceLabel || "حسب المساحة")}">
          </div>
          <div class="field field--full">
            <label class="field__label">ما تشمله الخدمة (بند في كل سطر)</label>
            <textarea class="field__textarea" data-srv-field="included">${esc((srv.included || []).join("\n"))}</textarea>
          </div>
        </div>
      </div>`
      )
      .join("")}

    <h2 style="font-size:1.25rem;margin-block-start:16px;">جدول حاسبة التقدير السريع (نوع المكان × المساحة)</h2>
    <p style="font-size:0.88rem;color:var(--ink-secondary);">
      أدخل السعر المبدئي بالجنيه لأي مساحة لتظهر فوراً بالتنسيق العربي (مثال: يبدأ من ٢٬٥٠٠ ج.م)، أو اتركه فارغاً ليظهر «حسب المساحة والتفاصيل».
    </p>
    ${places
      .map(
        (place) => `
      <div class="admin-item-card">
        <strong style="color:var(--gold-light);">${esc(place.label)}</strong>
        <div class="form-grid">
          ${areas
            .map((area) => {
              const cell = state.estimator.matrix?.[place.id]?.[area.id] || {};
              return `
              <div class="field" style="padding:12px;border:1px solid var(--line);border-radius:8px;">
                <span style="font-weight:700;font-size:0.9rem;color:var(--ink);">${esc(area.label)}</span>
                <label class="field__label" style="font-size:0.78rem;color:var(--ink-muted);">السعر المبدئي (ج.م)</label>
                <input class="field__input" type="number" min="0" dir="ltr" data-est-place="${esc(place.id)}" data-est-area="${esc(area.id)}" data-est-key="startingPrice" value="${cell.startingPrice ?? ""}" placeholder="حسب المساحة">
                <label class="field__label" style="font-size:0.78rem;color:var(--ink-muted);">المدة التقديرية</label>
                <input class="field__input" data-est-place="${esc(place.id)}" data-est-area="${esc(area.id)}" data-est-key="duration" value="${esc(cell.duration || "")}">
              </div>`;
            })
            .join("")}
        </div>
      </div>`
      )
      .join("")}
  `;

  panel.querySelectorAll("[data-srv-idx]").forEach((card) => {
    const idx = Number(card.dataset.srvIdx);
    card.querySelectorAll("[data-srv-field]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.srvField;
        const srv = state.services.items[idx];
        if (key === "price") srv.price = parseOptionalPrice(input.value);
        else if (key === "included") srv.included = input.value.split("\n").map((s) => s.trim()).filter(Boolean);
        else srv[key] = input.value;
      });
    });
  });

  panel.querySelectorAll("[data-est-key]").forEach((input) => {
    input.addEventListener("input", () => {
      const { estPlace, estArea, estKey } = input.dataset;
      state.estimator.matrix[estPlace] = state.estimator.matrix[estPlace] || {};
      state.estimator.matrix[estPlace][estArea] = state.estimator.matrix[estPlace][estArea] || {};
      state.estimator.matrix[estPlace][estArea][estKey] =
        estKey === "startingPrice" ? parseOptionalPrice(input.value) : input.value;
    });
  });
}

/* Panel 3: Before/After & Gallery Slots */
function renderGalleryPanel() {
  const panel = document.getElementById("panel-gallery");
  panel.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <h2 style="font-size:1.25rem;">مقارنات قبل وبعد (${state.beforeAfter.slots.length})</h2>
      <button class="btn btn--secondary" type="button" id="btn-add-ba">+ إضافة مقارنة قبل/بعد</button>
    </div>
    ${state.beforeAfter.slots
      .map(
        (slot, idx) => `
      <div class="admin-item-card" data-ba-idx="${idx}">
        <div class="admin-item-card__head">
          <strong style="color:var(--gold-light);">${esc(slot.title)}</strong>
          <button class="btn btn--ghost" type="button" data-del-ba="${idx}" style="color:var(--danger);">حذف</button>
        </div>
        <div class="form-grid">
          <div class="field field--full">
            <label class="field__label">عنوان العمل</label>
            <input class="field__input" data-ba-field="title" value="${esc(slot.title)}">
          </div>
          <div class="field">
            <label class="field__label">رابط صورة «قبل» (مثال: /assets/images/before1.jpg)</label>
            <input class="field__input" dir="ltr" data-ba-field="beforeImage" value="${esc(slot.beforeImage || "")}" placeholder="اتركه فارغاً للإطار البديل">
          </div>
          <div class="field">
            <label class="field__label">رابط صورة «بعد» (مثال: /assets/images/after1.jpg)</label>
            <input class="field__input" dir="ltr" data-ba-field="afterImage" value="${esc(slot.afterImage || "")}" placeholder="اتركه فارغاً للإطار البديل">
          </div>
          <div class="field field--full upload-row">
            <span class="upload-row__hint">أو ارفع الصور من جهازك (بتتحول WebP وبتتصغّر تلقائيًا):</span>
            <label class="btn btn--ghost upload-btn">
              <input type="file" accept="image/*" hidden data-upload-kind="ba" data-upload-idx="${idx}" data-upload-field="beforeImage" data-upload-label="${esc(slot.title)} - قبل">
              رفع صورة «قبل»
            </label>
            <label class="btn btn--ghost upload-btn">
              <input type="file" accept="image/*" hidden data-upload-kind="ba" data-upload-idx="${idx}" data-upload-field="afterImage" data-upload-label="${esc(slot.title)} - بعد">
              رفع صورة «بعد»
            </label>
          </div>
        </div>
      </div>`
      )
      .join("")}

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-block-start:16px;">
      <h2 style="font-size:1.25rem;">مساحات صور الصفحات (${(state.gallerySlots || []).length})</h2>
      <button class="btn btn--secondary" type="button" id="btn-add-slot">+ إضافة مساحة صورة</button>
    </div>
    ${(state.gallerySlots || [])
      .map(
        (slot, idx) => `
      <div class="admin-item-card" data-slot-idx="${idx}">
        <div class="admin-item-card__head">
          <strong style="color:var(--gold-light);">${esc(slot.label)}</strong>
          <button class="btn btn--ghost" type="button" data-del-slot="${idx}" style="color:var(--danger);">حذف</button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label class="field__label">وصف المساحة</label>
            <input class="field__input" data-slot-field="label" value="${esc(slot.label)}">
          </div>
          <div class="field">
            <label class="field__label">الصفحة</label>
            <select class="field__select" data-slot-field="page">
              <option value="finishing" ${slot.page === "finishing" ? "selected" : ""}>التشطيبات</option>
              <option value="about" ${slot.page === "about" ? "selected" : ""}>عننا</option>
            </select>
          </div>
          <div class="field">
            <label class="field__label">نسبة الأبعاد</label>
            <input class="field__input" dir="ltr" data-slot-field="aspect" value="${esc(slot.aspect || "4/3")}">
          </div>
          <div class="field">
            <label class="field__label">رابط الصورة</label>
            <input class="field__input" dir="ltr" data-slot-field="imageUrl" value="${esc(slot.imageUrl || "")}" placeholder="/assets/images/photo.jpg">
          </div>
          <div class="field field--full upload-row">
            <span class="upload-row__hint">أو ارفع صورة من جهازك:</span>
            <label class="btn btn--ghost upload-btn">
              <input type="file" accept="image/*" hidden data-upload-kind="slot" data-upload-idx="${idx}" data-upload-field="imageUrl" data-upload-label="${esc(slot.label)}">
              رفع صورة
            </label>
            ${slot.imageUrl ? `<span class="upload-thumb"><img src="${esc(siteUrl(slot.imageUrl))}" alt=""></span>` : ""}
          </div>
        </div>
      </div>`
      )
      .join("")}
  `;

  panel.querySelector("#btn-add-ba").addEventListener("click", () => {
    state.beforeAfter.slots.push({
      id: `ba-${Date.now()}`,
      title: "مشروع جديد — الساحل الشمالي",
      beforeLabel: "قبل التنظيف",
      afterLabel: "بعد التنظيف",
      beforePlaceholder: "مساحة مخصصة لصورة قبل التنظيف · ٤:٣",
      afterPlaceholder: "مساحة مخصصة لصورة بعد التنظيف · ٤:٣",
      beforeImage: "",
      afterImage: ""
    });
    renderGalleryPanel();
  });

  panel.querySelectorAll("[data-del-ba]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.beforeAfter.slots.splice(Number(btn.dataset.delBa), 1);
      renderGalleryPanel();
    });
  });

  panel.querySelectorAll("[data-ba-idx]").forEach((card) => {
    const idx = Number(card.dataset.baIdx);
    card.querySelectorAll("[data-ba-field]").forEach((input) => {
      input.addEventListener("input", () => {
        state.beforeAfter.slots[idx][input.dataset.baField] = input.value;
      });
    });
  });

  panel.querySelector("#btn-add-slot").addEventListener("click", () => {
    state.gallerySlots = state.gallerySlots || [];
    state.gallerySlots.push({
      id: `slot-${Date.now()}`,
      page: "finishing",
      label: "مساحة صورة جديدة · ٤:٣",
      aspect: "4/3",
      imageUrl: ""
    });
    renderGalleryPanel();
  });

  panel.querySelectorAll("[data-del-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.gallerySlots.splice(Number(btn.dataset.delSlot), 1);
      renderGalleryPanel();
    });
  });

  panel.querySelectorAll("[data-slot-idx]").forEach((card) => {
    const idx = Number(card.dataset.slotIdx);
    card.querySelectorAll("[data-slot-field]").forEach((input) => {
      input.addEventListener("input", () => {
        state.gallerySlots[idx][input.dataset.slotField] = input.value;
      });
    });
  });

  panel.querySelectorAll("input[type=file][data-upload-kind]").forEach((input) => {
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const { uploadKind, uploadIdx, uploadField, uploadLabel } = input.dataset;
      const idx = Number(uploadIdx);
      const label = input.closest(".upload-btn");
      const previousText = label ? label.lastChild.textContent : "";
      if (label) label.lastChild.textContent = " بنرفع…";
      try {
        setStatus(`بنرفع الصورة: ${uploadLabel}…`);
        const url = await uploadImage(file, uploadLabel);
        if (uploadKind === "ba") state.beforeAfter.slots[idx][uploadField] = url;
        else state.gallerySlots[idx][uploadField] = url;
        setStatus(`اترفعت الصورة: ${url} — اضغط «حفظ ونشر التعديلات» لتثبيت باقي التعديلات.`);
        renderGalleryPanel();
      } catch (err) {
        setStatus(err.message, true);
        if (label) label.lastChild.textContent = previousText;
      } finally {
        input.value = "";
      }
    });
  });
}

/* Panel 4: Contact, Hero Copy & Admin Password */
function renderGeneralPanel() {
  const panel = document.getElementById("panel-general");
  panel.innerHTML = `
    <div class="admin-item-card">
      <strong style="color:var(--gold-light);">بيانات التواصل</strong>
      <div class="form-grid">
        <div class="field">
          <label class="field__label">رقم الهاتف (للعرض)</label>
          <input class="field__input" dir="ltr" data-gen="contact.phoneDisplay" value="${esc(state.contact.phoneDisplay)}">
        </div>
        <div class="field">
          <label class="field__label">رقم الاتصال (بدون مسافات)</label>
          <input class="field__input" dir="ltr" data-gen="contact.phoneHref" value="${esc(state.contact.phoneHref)}">
        </div>
        <div class="field">
          <label class="field__label">رقم واتساب (كود الدولة بدون +)</label>
          <input class="field__input" dir="ltr" data-gen="contact.whatsappNumber" value="${esc(state.contact.whatsappNumber)}">
        </div>
        <div class="field">
          <label class="field__label">ساعات العمل</label>
          <input class="field__input" data-gen="contact.hours" value="${esc(state.contact.hours)}">
        </div>
      </div>
    </div>

    <div class="admin-item-card">
      <strong style="color:var(--gold-light);">عنوان الصفحة الرئيسية</strong>
      <div class="form-grid">
        <div class="field field--full">
          <label class="field__label">العنوان الرئيسي (Hero)</label>
          <input class="field__input" data-gen="hero.headline" value="${esc(state.hero.headline)}">
        </div>
        <div class="field field--full">
          <label class="field__label">السطر الداعم</label>
          <textarea class="field__textarea" data-gen="hero.subheadline">${esc(state.hero.subheadline)}</textarea>
        </div>
      </div>
    </div>

    <div class="admin-item-card">
      <strong style="color:var(--gold-light);">تغيير كلمة مرور لوحة التحكم</strong>
      <div class="form-grid">
        <div class="field">
          <label class="field__label">كلمة مرور جديدة</label>
          <input class="field__input" type="password" id="new-admin-pass" placeholder="اتركه فارغاً بدون تغيير">
        </div>
        <div class="field" style="justify-content:flex-end;">
          <button class="btn btn--secondary" type="button" id="btn-update-pass">تطبيق كلمة المرور الجديدة</button>
        </div>
      </div>
      <div style="margin-block-start:12px;">
        <button class="btn btn--ghost" type="button" id="btn-clear-preview" style="color:var(--ink-secondary);">
          مسح المعاينة المحلية والعودة لملف content.json الأصلي
        </button>
      </div>
    </div>
  `;

  panel.querySelectorAll("[data-gen]").forEach((input) => {
    input.addEventListener("input", () => {
      const [section, key] = input.dataset.gen.split(".");
      state[section][key] = input.value;
    });
  });

  panel.querySelector("#btn-update-pass").addEventListener("click", async () => {
    const next = panel.querySelector("#new-admin-pass").value.trim();
    if (next.length < 6) {
      setStatus("كلمة المرور يجب أن تكون ٦ أحرف على الأقل.", true);
      return;
    }
    state.admin.passwordHash = await hashPassword(next);
    panel.querySelector("#new-admin-pass").value = "";
    setStatus("تم تحديث بصمة كلمة المرور. اضغط «حفظ التعديلات» لتثبيتها.");
  });

  panel.querySelector("#btn-clear-preview").addEventListener("click", () => {
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    setStatus("تم مسح المعاينة المحلية. سيتم تحديث الصفحة الآن...");
    setTimeout(() => location.reload(), 600);
  });
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "content.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

async function saveContent() {
  const cfg = ghConfig();
  const saveBtn = document.getElementById("btn-save-content");
  const originalLabel = saveBtn.textContent;

  if (!cfg.token) {
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
    setStatus(
      "التعديلات ظاهرة في المعاينة على المتصفح بس. عشان تنشرها على الموقع: الصق توكن GitHub فوق واضغط «حفظ ونشر التعديلات» تاني، أو نزّل ملف JSON وارفعه يدويًا.",
      true
    );
    document.getElementById("github-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "بنرفع على GitHub…";
  setStatus("بنحفظ التعديلات على GitHub…");

  try {
    const file = await ghGetFile("data/content.json");
    const payload = JSON.stringify(state, null, 2) + "\n";
    const result = await ghPutFile(
      "data/content.json",
      b64EncodeUnicode(payload),
      "تحديث محتوى الموقع من لوحة التحكم",
      file.sha
    );
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    const commitUrl = result?.commit?.html_url || `https://github.com/${cfg.owner}/${cfg.repo}/commits/${cfg.branch}`;
    setGhBadge(`متصل · ${cfg.owner}/${cfg.repo}`, "ok");
    setStatus(`تم النشر. GitHub بيجهّز الموقع خلال دقيقة تقريبًا. تفاصيل الالتزام: ${commitUrl}`);
    const statusEl = document.getElementById("admin-status");
    if (statusEl && commitUrl) {
      statusEl.innerHTML = `تم النشر على GitHub. الموقع بيتحدث خلال دقيقة تقريبًا. <a href="${esc(commitUrl)}" target="_blank" rel="noopener" style="text-decoration:underline;">شوف الالتزام على GitHub</a>`;
    }
  } catch (err) {
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
    setStatus(`${err.message} — التعديلات محفوظة في معاينة المتصفح لحد ما تحل المشكلة.`, true);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = originalLabel;
  }
}

function mountEditor() {
  document.getElementById("admin-gate-wrap").hidden = true;
  document.getElementById("admin-app").hidden = false;

  renderPackagesPanel();
  renderPricingPanel();
  renderGalleryPanel();
  renderGeneralPanel();

  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".admin-tab").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.toggle("is-active", p.id === `panel-${target}`));
    });
  });

  document.getElementById("btn-save-content").addEventListener("click", saveContent);
  document.getElementById("btn-download-json").addEventListener("click", downloadJson);

  const testBtn = document.getElementById("btn-test-gh");
  if (testBtn) testBtn.addEventListener("click", testGitHubConnection);

  const savedRepo = sessionStorage.getItem(GH_REPO_KEY);
  if (savedRepo) {
    try {
      const parsed = JSON.parse(savedRepo);
      if (parsed.owner) document.getElementById("gh-owner").value = parsed.owner;
      if (parsed.repo) document.getElementById("gh-repo").value = parsed.repo;
      if (parsed.branch) document.getElementById("gh-branch").value = parsed.branch;
    } catch {
      /* ignore */
    }
  }
  const savedToken = sessionStorage.getItem(GH_TOKEN_KEY);
  if (savedToken) {
    document.getElementById("gh-token").value = savedToken;
    setGhBadge("توكن محفوظ في التاب ده", "idle");
    testGitHubConnection();
  }
  document.getElementById("btn-logout").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.reload();
  });
}

async function initAdmin() {
  const data = await loadContent();
  if (!data) return;
  state = structuredClone(data);
  mountSharedChrome(state, "admin");

  const storedPass = sessionStorage.getItem(SESSION_KEY);
  if (storedPass) {
    const h = await hashPassword(storedPass);
    if (h === state.admin?.passwordHash) {
      activePassword = storedPass;
      mountEditor();
      return;
    }
  }

  const form = document.getElementById("admin-login-form");
  const errorEl = document.getElementById("admin-login-error");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pass = document.getElementById("admin-pass").value;
    const h = await hashPassword(pass);
    if (h === state.admin?.passwordHash) {
      activePassword = pass;
      sessionStorage.setItem(SESSION_KEY, pass);
      errorEl.textContent = "";
      mountEditor();
    } else {
      errorEl.textContent = "كلمة المرور غير صحيحة.";
      errorEl.classList.add("is-error");
    }
  });
}

initAdmin();
