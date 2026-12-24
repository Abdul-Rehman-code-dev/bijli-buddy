// Feature 2: Appliance-Based Monthly Bill Estimator — Single hero PKR KPI + clean drawers

import {
  QUICK_ADD_CATALOG,
  applianceMonthlyKwh,
  calculateBillFromUnits,
  formatPkr,
} from "./data.js";

const CHEVRON_SVG = `<svg class="drawer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>`;

export function getEstimatedSummary(state) {
  const withKwh = state.appliances.map((app) => ({
    ...app,
    kwh: applianceMonthlyKwh(app),
  }));
  const totalKwh = withKwh.reduce((sum, a) => sum + a.kwh, 0);
  const bill = calculateBillFromUnits(totalKwh, {
    protectedEligible: state.protectedEligible,
    fcaPerUnit: state.fcaPerUnit,
  });
  return { withKwh, totalKwh, bill };
}

export function renderEstimatorTab(container, ctx) {
  const { state, saveState, showToast, onEstimateChange } = ctx;
  const isUr = state.language === "roman-ur";
  const { withKwh, totalKwh, bill } = getEstimatedSummary(state);

  const sortedByKwh = [...withKwh].filter((a) => a.enabled && a.kwh > 0).sort((a, b) => b.kwh - a.kwh);
  const maxAppKwh = sortedByKwh.length ? sortedByKwh[0].kwh : 1;

  const isAmberAlert = bill.lostProtectedCliff || (totalKwh > 175 && totalKwh <= 200) || (bill.unitsToNextSlab !== null && bill.unitsToNextSlab <= 35 && totalKwh > 0);
  const slabSegments = Array.from({ length: 7 }, (_, i) => {
    const filled = totalKwh > 0 && i <= bill.slabIndex;
    const tone = i >= 3 ? "filled-amber" : "filled-teal";
    return `<div class="slab-seg ${filled ? tone : ""}"></div>`;
  }).join("");

  let cliffBanner = "";
  if (bill.lostProtectedCliff) {
    cliffBanner = `<div class="alert alert-amber" style="margin-top:14px;"><strong>${isUr ? "200-Unit Limit Cross Ho Gayi" : "Protected 200-unit cliff crossed"}</strong> — ${
      isUr
        ? `Aap ${Math.round(totalKwh - 200)} units zyada hain. Is se neechay aane par rate kam ho sakta hai.`
        : `${Math.round(totalKwh - 200)} kWh above 200. Staying ≤200 restores Protected tariff rates over 6 months.`
    }</div>`;
  } else if (totalKwh > 175 && totalKwh <= 200) {
    cliffBanner = `<div class="alert alert-amber" style="margin-top:14px;"><strong>${isUr ? "200 Cliff ke Kareeb" : "Near 200-unit cliff"}</strong> — ${
      isUr
        ? `Sirf ${Math.round((200 - totalKwh) * 10) / 10} units baqi hain.`
        : `Only ${Math.round((200 - totalKwh) * 10) / 10} kWh margin left.`
    }</div>`;
  } else if (bill.unitsToNextSlab !== null && bill.unitsToNextSlab <= 35 && totalKwh > 0) {
    cliffBanner = `<div class="alert alert-amber" style="margin-top:14px;"><strong>${isUr ? "Agla Slab Kareeb" : "Approaching next slab"}</strong> — ${bill.unitsToNextSlab} kWh away from crossing ${bill.nextSlabAt} units.</div>`;
  }

  const applianceRows = withKwh
    .map((app) => {
      const sharePct = totalKwh > 0 ? Math.round((app.kwh / totalKwh) * 100) : 0;
      const estCost = app.enabled ? formatPkr(app.kwh * (bill.effectivePerUnit || 35)) : "Off";
      const isHeavy = app.kwh >= 100;
      return `
        <div class="app-item ${app.enabled ? "" : "is-off"}" data-app-id="${app.id}">
          <div class="app-item-top">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <label class="switch" title="Toggle appliance">
                <input type="checkbox" data-toggle="${app.id}" ${app.enabled ? "checked" : ""} />
                <span class="switch-slider"></span>
              </label>
              <div style="min-width:0;">
                <div class="app-name">${escapeHtml(app.name)}</div>
                <div class="app-sub">${app.enabled ? `${Math.round(app.kwh * 10) / 10} kWh/mo · ${sharePct}%` : "Excluded"}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span class="badge ${app.enabled ? (isHeavy ? "badge-amber" : "badge-teal") : ""} num">${estCost}</span>
              <button class="btn btn-sm btn-ghost" data-remove="${app.id}" type="button" aria-label="Remove appliance">✕</button>
            </div>
          </div>

          <div class="app-controls">
            <div class="mini-field">
              <label>Watts</label>
              <input type="number" min="1" max="10000" step="5" data-field="watts" data-id="${app.id}" value="${app.watts}" />
            </div>
            <div class="mini-field">
              <label>Qty</label>
              <input type="number" min="1" max="50" step="1" data-field="qty" data-id="${app.id}" value="${app.qty}" />
            </div>
            <div class="mini-field">
              <label>Hrs/Day</label>
              <input type="number" min="0" max="24" step="0.1" data-field="hours" data-id="${app.id}" value="${app.hours}" />
            </div>
          </div>
          ${
            app.enabled
              ? `<div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((app.kwh / maxAppKwh) * 100))}%;background:${isHeavy ? "var(--amber)" : "var(--accent)"};"></div></div>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  const quickChips = QUICK_ADD_CATALOG.map(
    (item, i) => `<button class="chip" type="button" data-quick-add="${i}">+ ${escapeHtml(item.name)}</button>`
  ).join("");

  container.innerHTML = `
    <!-- Single Hero Bill KPI -->
    <div class="card card-hero ${isAmberAlert ? "is-amber" : "is-teal"}">
      <div class="card-head">
        <div>
          <div class="eyebrow">${isUr ? "Mahana Bill Andaaza" : "Estimated Monthly Bill"}</div>
          <h2 class="card-title">${isUr ? "Appliances & Slab Impact" : "Live Slab Estimator"}</h2>
        </div>
        <span class="badge ${bill.isProtected ? "badge-teal" : "badge-amber"}">${bill.slabLabel}</span>
      </div>

      <div class="hero-stat-row">
        <div>
          <div class="hero-stat-label">${isUr ? "Est. Payable (incl. taxes & FCA)" : "Estimated payable (incl. taxes & FCA)"}</div>
          <div class="hero-stat-value ${isAmberAlert ? "text-amber" : "text-teal"}">${formatPkr(bill.totalPkr)}</div>
        </div>
        <div class="hero-meta-pills">
          <span class="badge num">${Math.round(totalKwh)} kWh / mo</span>
          <span class="badge num">Rs. ${bill.effectivePerUnit} / unit</span>
          <span class="badge num">${bill.unitsToNextSlab === null ? "Top slab" : `${bill.unitsToNextSlab} kWh to ${bill.nextSlabAt}`}</span>
        </div>
      </div>

      <div class="slab-bar">${slabSegments}</div>
      <div class="slab-labels">
        <span>0-100</span><span>101-200</span><span>201-300</span><span>301-400</span><span>401-500</span><span>501-600</span><span>600+</span>
      </div>

      ${cliffBanner}
    </div>

    <!-- Collapsible Bill Breakdown & Tariff Controls -->
    <details class="drawer">
      <summary>
        <span class="drawer-summary-left">
          ${isUr ? "Bill Details / Breakdown & Tariff Settings" : "Details / Breakdown & Tariff Settings"}
          <span class="badge num">Base Rs. ${bill.baseRate}</span>
        </span>
        ${CHEVRON_SVG}
      </summary>
      <div class="drawer-body">
        <div class="btn-row" style="justify-content:space-between;margin-bottom:14px;">
          <label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--text-muted);cursor:pointer;">
            <input id="protected-toggle" type="checkbox" ${state.protectedEligible ? "checked" : ""} style="accent-color:var(--accent);width:16px;height:16px;" />
            ${isUr ? "Last 6 mahine ≤200 units (Protected)" : "6-mo history ≤200 units (Protected eligible)"}
          </label>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="field-label" style="margin:0;">FCA / unit</span>
            <input id="fca-input" class="input num" style="width:76px;padding:6px 8px;font-size:0.84rem;" type="number" step="0.2" min="0" max="25" value="${state.fcaPerUnit}" />
          </div>
        </div>
        <div class="breakdown-row"><span>Base Energy (${Math.round(totalKwh)} × Rs. ${bill.baseRate})</span><span class="num">${formatPkr(bill.energyCharge)}</span></div>
        <div class="breakdown-row"><span>Fixed Connection Charge</span><span class="num">${formatPkr(bill.fixedCharge)}</span></div>
        <div class="breakdown-row"><span>Est. Fuel Cost Adj. (FCA)</span><span class="num">${formatPkr(bill.fcaCharge)}</span></div>
        <div class="breakdown-row"><span>Est. QTA &amp; FC Surcharge</span><span class="num">${formatPkr(bill.qtaFcCharge)}</span></div>
        <div class="breakdown-row"><span>Electricity Duty (1.5%)</span><span class="num">${formatPkr(bill.duty)}</span></div>
        <div class="breakdown-row"><span>GST (18%)</span><span class="num">${formatPkr(bill.gst)}</span></div>
        <div class="breakdown-row" style="font-weight:700;padding-top:10px;">
          <span>Total Estimated Payable</span><span class="num text-teal">${formatPkr(bill.totalPkr)}</span>
        </div>
      </div>
    </details>

    <!-- Collapsible Add Appliance -->
    <details class="drawer">
      <summary>
        <span class="drawer-summary-left">${isUr ? "Naya Appliance Shamil Karein" : "Add Appliance"} <span class="badge badge-teal">+ Quick Add</span></span>
        ${CHEVRON_SVG}
      </summary>
      <div class="drawer-body">
        <div class="chip-row" style="margin-bottom:14px;">${quickChips}</div>
        <hr class="divider" />
        <div class="form-grid" style="margin-bottom:10px;">
          <div>
            <label class="field-label" for="new-app-name">Name</label>
            <input id="new-app-name" class="input" type="text" placeholder="e.g., Water Dispenser" />
          </div>
          <div>
            <label class="field-label" for="new-app-cat">Category</label>
            <select id="new-app-cat" class="select">
              <option value="cooling">Cooling</option>
              <option value="heavy">Heavy Load</option>
              <option value="essential">Essential</option>
              <option value="lighting">Lighting</option>
              <option value="standby">Standby / Electronics</option>
            </select>
          </div>
        </div>
        <div class="form-grid-3">
          <div>
            <label class="field-label" for="new-app-watts">Watts</label>
            <input id="new-app-watts" class="input num" type="number" min="1" value="150" />
          </div>
          <div>
            <label class="field-label" for="new-app-qty">Qty</label>
            <input id="new-app-qty" class="input num" type="number" min="1" value="1" />
          </div>
          <div>
            <label class="field-label" for="new-app-hours">Hrs/Day</label>
            <input id="new-app-hours" class="input num" type="number" min="0" max="24" step="0.1" value="4" />
          </div>
        </div>
        <button id="add-custom-app" class="btn btn-primary" style="width:100%;margin-top:12px;" type="button">Add Appliance</button>
      </div>
    </details>

    <!-- Active Appliances Card -->
    <div class="card">
      <div class="card-head">
        <div>
          <div class="eyebrow">${isUr ? "Ghar ke Appliances" : "Home Appliances"}</div>
          <h3 class="card-title">${isUr ? "Toggle & Edit Usage" : "Your Appliances"}</h3>
        </div>
        <span class="badge num">${state.appliances.filter((a) => a.enabled).length} / ${state.appliances.length} active</span>
      </div>
      <div class="appliance-list">${applianceRows}</div>
    </div>
  `;

  const refresh = () => {
    saveState();
    onEstimateChange();
    renderEstimatorTab(container, ctx);
  };

  container.querySelector("#protected-toggle").addEventListener("change", (e) => {
    state.protectedEligible = e.target.checked;
    refresh();
  });

  container.querySelector("#fca-input").addEventListener("change", (e) => {
    state.fcaPerUnit = Math.max(0, Math.min(25, parseFloat(e.target.value) || 0));
    refresh();
  });

  container.querySelectorAll("[data-toggle]").forEach((el) => {
    el.addEventListener("change", () => {
      const app = state.appliances.find((a) => a.id === el.getAttribute("data-toggle"));
      if (app) app.enabled = el.checked;
      refresh();
    });
  });

  container.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-remove");
      state.appliances = state.appliances.filter((a) => a.id !== id);
      showToast("Appliance removed");
      refresh();
    });
  });

  container.querySelectorAll("[data-field]").forEach((input) => {
    input.addEventListener("change", () => {
      const app = state.appliances.find((a) => a.id === input.getAttribute("data-id"));
      const field = input.getAttribute("data-field");
      const num = parseFloat(input.value);
      if (!app || Number.isNaN(num)) return;
      if (field === "hours") app.hours = Math.max(0, Math.min(24, num));
      if (field === "qty") app.qty = Math.max(1, Math.min(50, Math.round(num)));
      if (field === "watts") app.watts = Math.max(1, Math.min(10000, Math.round(num)));
      refresh();
    });
  });

  container.querySelectorAll("[data-quick-add]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const item = QUICK_ADD_CATALOG[parseInt(chip.getAttribute("data-quick-add"), 10)];
      if (!item) return;
      state.appliances.unshift({ ...item, id: `app-${Date.now()}`, enabled: true });
      showToast(`Added ${item.name}`);
      refresh();
    });
  });

  container.querySelector("#add-custom-app").addEventListener("click", () => {
    const name = container.querySelector("#new-app-name").value.trim();
    if (!name) return showToast("Enter an appliance name first.");
    state.appliances.unshift({
      id: `app-${Date.now()}`,
      name,
      category: container.querySelector("#new-app-cat").value,
      watts: Math.max(1, parseInt(container.querySelector("#new-app-watts").value, 10) || 100),
      qty: Math.max(1, parseInt(container.querySelector("#new-app-qty").value, 10) || 1),
      hours: Math.max(0, Math.min(24, parseFloat(container.querySelector("#new-app-hours").value) || 1)),
      enabled: true,
    });
    showToast(`Added ${name}`);
    refresh();
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
