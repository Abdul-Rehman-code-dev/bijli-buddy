// Feature 4 (Bonus): Gemini Bill Photo Reader with Diagnostics + Retry Live Scan + Demo Fallback

import { formatPkr } from "./data.js";

const CHEVRON_SVG = `<svg class="drawer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>`;

let demoBillsList = [];
let scanState = {
  loading: false,
  selectedFile: null,
  previewUrl: null,
  result: null,
  error: null,
};

async function loadDemoBillsList() {
  if (demoBillsList.length > 0) return demoBillsList;
  try {
    const res = await fetch("/api/demo-bills");
    const json = await res.json();
    demoBillsList = json.bills || [];
  } catch {
    demoBillsList = [
      { id: "ke-gulshan-high", label: "K-Electric — Gulshan (382 Units)", badge: "High Slab" },
      { id: "ke-clifton-ac", label: "K-Electric — PECHS (564 Units)", badge: "Heavy AC" },
      { id: "lesco-protected-edge", label: "LESCO — Near 200 Cliff (214 Units)", badge: "Cliff Warning" },
    ];
  }
  return demoBillsList;
}

async function runBillAnalysis({ file = null, demoId = null }, ctx, container) {
  scanState.loading = true;
  scanState.error = null;
  renderScannerTab(container, ctx);

  const form = new FormData();
  form.append("language", ctx.state.language);
  if (file) form.append("file", file);
  if (demoId) form.append("demo_id", demoId);

  try {
    const res = await fetch("/api/bill-analyze", { method: "POST", body: form });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.detail || `Server returned HTTP ${res.status}`);
    }
    const json = await res.json();
    scanState.result = json;
    if (ctx.refreshGeminiStatus) ctx.refreshGeminiStatus();
    ctx.showToast(
      json.mode === "live"
        ? `Extracted live via ${json.model}`
        : json.triggered_by_fallback
        ? `Fallback active (${json.error_code || "DEMO"})`
        : "Sample bill loaded"
    );
  } catch (err) {
    scanState.error = err.message || "Could not reach backend API.";
    ctx.showToast("Scan unavailable — try a sample bill below.");
  } finally {
    scanState.loading = false;
    renderScannerTab(container, ctx);
  }
}

export async function renderScannerTab(container, ctx) {
  const { state, showToast } = ctx;
  const isUr = state.language === "roman-ur";
  const samples = await loadDemoBillsList();

  const sampleButtonsHtml = samples
    .map(
      (b) => `
      <button class="demo-bill-btn" type="button" data-demo-id="${b.id}" ${scanState.loading ? "disabled" : ""}>
        <div>
          <div style="font-weight:600;font-size:0.88rem;">${escapeHtml(b.label)}</div>
          <div style="font-size:0.75rem;color:var(--text-dim);margin-top:2px;">${escapeHtml(b.badge)}</div>
        </div>
        <span class="badge">Demo</span>
      </button>
    `
    )
    .join("");

  let resultHtml = "";
  if (scanState.loading) {
    resultHtml = `
      <div class="card card-hero" style="text-align:center;padding:38px 20px;">
        <div class="spinner" style="width:24px;height:24px;border-width:2.5px;color:var(--accent);"></div>
        <h3 class="card-title" style="margin-top:14px;">${isUr ? "Bill read ho raha hai…" : "Reading electricity bill…"}</h3>
        <p class="card-desc">${isUr ? "Gemini Vision fields aur plain explanation nikaal raha hai." : "Resizing image and calling server-side Gemini Vision."}</p>
      </div>
    `;
  } else if (scanState.result) {
    const r = scanState.result;
    const d = r.data;
    const exp = (d.explanations && d.explanations[isUr ? "roman-ur" : "en"]) || {
      summary: "Bill extracted successfully.",
      why_high: "",
      quick_actions: [],
    };
    const maxBreak = Math.max(1, ...(d.breakdown || []).map((b) => Number(b.amount_pkr || 0)));

    const breakdownHtml = (d.breakdown || [])
      .map(
        (b) => `
        <div style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:4px;">
            <span class="text-muted">${escapeHtml(b.label)}</span>
            <span class="num" style="font-weight:600;">${formatPkr(b.amount_pkr)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.round((Math.max(0, b.amount_pkr) / maxBreak) * 100)}%;"></div>
          </div>
        </div>
      `
      )
      .join("");

    // Compact Scan Diagnostics bar ONLY shown when live fallback actually triggered
    const diagnosticsBar = r.triggered_by_fallback
      ? `
        <div class="diag-bar" style="margin-bottom:14px;">
          <div class="diag-meta">
            <span class="badge badge-amber">${escapeHtml(r.error_code || "FALLBACK")}</span>
            <span>${escapeHtml(r.reason)}</span>
          </div>
          ${
            scanState.selectedFile
              ? `<button id="retry-live-btn" class="btn btn-sm btn-amber" type="button">↻ Retry Live Scan</button>`
              : ""
          }
        </div>
      `
      : "";

    resultHtml = `
      <div class="stack">
        <div class="card card-hero ${r.mode === "live" ? "is-teal" : ""}">
          <div class="card-head">
            <div>
              <div class="eyebrow">${escapeHtml(d.provider)} · ${escapeHtml(d.billing_month)}</div>
              <h3 class="card-title">${escapeHtml(r.source_filename || "Bill Result")}</h3>
            </div>
            <span class="badge ${r.mode === "live" ? "badge-teal" : "badge-amber"}">
              ${r.mode === "live" ? "Live Gemini" : r.triggered_by_fallback ? "Demo Fallback" : "Demo Sample"}
            </span>
          </div>

          ${diagnosticsBar}

          <div class="hero-stat-row">
            <div>
              <div class="hero-stat-label">${isUr ? "Payable (Due Date tak)" : "Payable within due date"}</div>
              <div class="hero-stat-value text-teal">${formatPkr(d.payable_within_due_date)}</div>
            </div>
            <div class="hero-meta-pills">
              <span class="badge num">${d.units_consumed} kWh</span>
              <span class="badge badge-amber num">Due ${escapeHtml(d.due_date)}</span>
              <span class="badge">${escapeHtml(d.slab_label)}</span>
            </div>
          </div>

          <hr class="divider" />

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <div class="eyebrow">${isUr ? "Aasaan Summary" : "Plain Summary"}</div>
            <div class="seg-switch" role="group" aria-label="Explanation language">
              <button type="button" class="seg-btn ${!isUr ? "active" : ""}" data-exp-lang="en">English</button>
              <button type="button" class="seg-btn ${isUr ? "active" : ""}" data-exp-lang="roman-ur">Roman Urdu</button>
            </div>
          </div>

          <p style="margin:0 0 8px;font-size:0.9rem;line-height:1.55;">${escapeHtml(exp.summary)}</p>
          ${exp.why_high ? `<div class="alert alert-amber" style="margin-top:8px;"><strong>${isUr ? "Main Wajah:" : "Main Driver:"}</strong> ${escapeHtml(exp.why_high)}</div>` : ""}

          ${
            (exp.quick_actions || []).length
              ? `
                <ul style="margin:12px 0 0;padding-left:18px;font-size:0.85rem;color:var(--text-muted);line-height:1.55;">
                  ${exp.quick_actions.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
                </ul>
              `
              : ""
          }
        </div>

        <details class="drawer">
          <summary>
            <span class="drawer-summary-left">${isUr ? "Details / Charge Breakdown" : "Details / Charge Breakdown"}</span>
            ${CHEVRON_SVG}
          </summary>
          <div class="drawer-body">
            <div class="extract-grid" style="margin-bottom:14px;">
              <div class="extract-cell">
                <div class="kpi-label">After Due Date</div>
                <div class="extract-val">${formatPkr(d.payable_after_due_date)}</div>
              </div>
              <div class="extract-cell">
                <div class="kpi-label">Consumer / Ref No.</div>
                <div class="extract-val" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-size:0.84rem;">${escapeHtml(d.consumer_ref)}</span>
                  <button id="copy-ref-btn" class="chip" type="button">Copy</button>
                </div>
              </div>
              <div class="extract-cell">
                <div class="kpi-label">Category</div>
                <div class="extract-val" style="font-size:0.82rem;">${escapeHtml(d.tariff_category)}</div>
              </div>
            </div>
            ${d.peak_offpeak_note ? `<p style="font-size:0.8rem;color:var(--text-dim);margin:0 0 12px;">${escapeHtml(d.peak_offpeak_note)}</p>` : ""}
            ${breakdownHtml}
          </div>
        </details>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="grid-2">
      <div class="stack">
        <div class="card card-hero">
          <div class="card-head">
            <div>
              <div class="eyebrow">Gemini Vision · Server-Side</div>
              <h2 class="card-title">${isUr ? "Bill Photo Reader" : "Scan Electricity Bill"}</h2>
              <p class="card-desc">${isUr ? "Bill ki photo upload karein — key server par mehfooz rehti hai." : "Snap or upload a K-Electric / DISCO bill photo. Images are resized server-side before Gemini analysis."}</p>
            </div>
            <span class="badge badge-teal">AI Scan</span>
          </div>

          <div id="bill-dropzone" class="dropzone">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent-text)" stroke-width="1.8" style="margin-bottom:8px;">
              <path d="M4 7V5a2 2 0 012-2h2M16 3h2a2 2 0 012 2v2M20 17v2a2 2 0 01-2 2h-2M8 21H6a2 2 0 01-2-2v-2"/>
              <path d="M8 12h8M8 15h5M8 9h8"/>
            </svg>
            <div style="font-weight:600;font-size:0.94rem;margin-bottom:4px;">${isUr ? "Photo drop karein ya camera kholein" : "Drop bill photo or take a picture"}</div>
            <div style="font-size:0.78rem;color:var(--text-dim);margin-bottom:14px;">JPG, PNG, WebP · Auto-compressed to max 1600px JPEG</div>
            <div class="btn-row" style="justify-content:center;">
              <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                Snap Photo
                <input id="camera-input" type="file" accept="image/*" capture="environment" hidden />
              </label>
              <label class="btn btn-sm" style="cursor:pointer;">
                Upload Image
                <input id="file-input" type="file" accept="image/*" hidden />
              </label>
            </div>
            ${scanState.previewUrl ? `<img class="preview-img" src="${scanState.previewUrl}" alt="Bill preview" />` : ""}
          </div>

          ${
            scanState.selectedFile
              ? `
                <div class="btn-row" style="margin-top:12px;justify-content:space-between;">
                  <span style="font-size:0.76rem;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%;">${escapeHtml(scanState.selectedFile.name)}</span>
                  <button id="analyze-upload-btn" class="btn btn-primary btn-sm" type="button" ${scanState.loading ? "disabled" : ""}>
                    ${scanState.loading ? "Analyzing…" : "Extract Live"}
                  </button>
                </div>
              `
              : ""
          }

          ${scanState.error ? `<div class="alert alert-amber" style="margin-top:12px;">${escapeHtml(scanState.error)}</div>` : ""}
        </div>

        <details class="drawer" ${!scanState.result ? "open" : ""}>
          <summary>
            <span class="drawer-summary-left">${isUr ? "Sample Demo Bills" : "Sample Demo Bills"} <span class="badge">${samples.length}</span></span>
            ${CHEVRON_SVG}
          </summary>
          <div class="drawer-body">
            <div class="stack" style="gap:8px;">${sampleButtonsHtml}</div>
          </div>
        </details>
      </div>

      <div>
        ${
          resultHtml ||
          `
            <div class="card">
              <div class="empty-state">
                <strong style="color:var(--text);display:block;margin-bottom:4px;">${isUr ? "Scan ke liye tayyar" : "Ready to inspect a bill"}</strong>
                ${isUr ? "Photo upload karein ya sample demo bill select karein." : "Upload a bill photo or pick a sample bill to see extracted fields and a plain English / Roman Urdu breakdown."}
              </div>
            </div>
          `
        }
      </div>
    </div>
  `;

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return showToast("Please choose an image (JPG, PNG, WebP).");
    if (scanState.previewUrl) URL.revokeObjectURL(scanState.previewUrl);
    scanState.selectedFile = file;
    scanState.previewUrl = URL.createObjectURL(file);
    runBillAnalysis({ file }, ctx, container);
  };

  container.querySelector("#camera-input").addEventListener("change", (e) => handleFile(e.target.files?.[0]));
  container.querySelector("#file-input").addEventListener("change", (e) => handleFile(e.target.files?.[0]));

  const dropzone = container.querySelector("#bill-dropzone");
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-drag");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-drag"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-drag");
    handleFile(e.dataTransfer?.files?.[0]);
  });

  const analyzeBtn = container.querySelector("#analyze-upload-btn");
  if (analyzeBtn) {
    analyzeBtn.addEventListener("click", () => {
      if (scanState.selectedFile) runBillAnalysis({ file: scanState.selectedFile }, ctx, container);
    });
  }

  const retryBtn = container.querySelector("#retry-live-btn");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      if (scanState.selectedFile) runBillAnalysis({ file: scanState.selectedFile }, ctx, container);
    });
  }

  container.querySelectorAll("[data-demo-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const demoId = btn.getAttribute("data-demo-id");
      scanState.selectedFile = null;
      if (scanState.previewUrl) {
        URL.revokeObjectURL(scanState.previewUrl);
        scanState.previewUrl = null;
      }
      runBillAnalysis({ demoId }, ctx, container);
    });
  });

  container.querySelectorAll("[data-exp-lang]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.setLanguage(btn.getAttribute("data-exp-lang")));
  });

  const copyBtn = container.querySelector("#copy-ref-btn");
  if (copyBtn && scanState.result?.data?.consumer_ref) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(scanState.result.data.consumer_ref);
        showToast("Copied Consumer / Ref No.");
      } catch {
        showToast("Copy unavailable in this context.");
      }
    });
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
