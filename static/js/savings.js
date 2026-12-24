// Feature 3: Ranked Money-Saving Changes — Calm glass hero + simulation toggles

import { calculateBillFromUnits, formatPkr } from "./data.js";
import { getEstimatedSummary } from "./estimator.js";

const CHEVRON_SVG = `<svg class="drawer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>`;

export function buildRankedSavings(state) {
  const { withKwh, totalKwh, bill } = getEstimatedSummary(state);
  const opts = { protectedEligible: state.protectedEligible, fcaPerUnit: state.fcaPerUnit };

  const active = withKwh.filter((a) => a.enabled && a.kwh > 0);
  const acUnits = active.filter((a) => /ac/i.test(a.name));
  const nonInvAc = active.filter((a) => /non-inverter/i.test(a.name));
  const heavyUnits = active.filter((a) => a.category === "heavy" || /iron|washer|motor|pump|kettle|microwave/i.test(a.name));
  const fans = active.filter((a) => /fan/i.test(a.name) && a.watts >= 55);
  const standbyUnits = active.filter((a) => a.category === "standby" || /tv|router|set-top|ups/i.test(a.name));
  const fridgeUnits = active.filter((a) => /fridge|refrigerator|freezer/i.test(a.name));
  const lights = active.filter((a) => a.category === "lighting" || /bulb|light/i.test(a.name));

  const sumKwh = (list) => list.reduce((s, a) => s + a.kwh, 0);
  const candidates = [];

  if (nonInvAc.length > 0) {
    candidates.push({
      id: "upgrade-inv-ac",
      title: "Switch Non-Inverter AC to Inverter / Trim 2h",
      titleUr: "Purana AC Inverter se badlein ya 2 ghante kam chalayen",
      detail: "Fixed-speed compressors draw 1,800W+ constantly. Upgrading or trimming runtime cuts ~42% of AC load.",
      detailUr: "Purana non-inverter AC lagatar 1,800W+ kheenchtay hain. Inverter ya runtime kam karne se ~42% bijli bachti hai.",
      effort: "High Impact",
      tag: "badge-amber",
      kwhSaved: Math.round(sumKwh(nonInvAc) * 0.42 * 10) / 10,
    });
  }

  if (acUnits.length > 0) {
    candidates.push({
      id: "ac-26c",
      title: "Set AC to 24°C–26°C + Run Ceiling Fan",
      titleUr: "AC 24°C–26°C par rakhein aur saath pankha chalayen",
      detail: "Each 1°C increase between 20°C and 26°C trims ~6% cooling draw while a 70W fan maintains comfort.",
      detailUr: "20°C se 26°C tak har 1°C barhane se ~6% bijli bachti hai. Saath pankha chalane se kamra thanda rehta hai.",
      effort: "Quick Win",
      tag: "badge-teal",
      kwhSaved: Math.round(sumKwh(acUnits) * 0.22 * 10) / 10,
    });

    candidates.push({
      id: "ac-timer-filter",
      title: "Clean AC Filters & Use Sleep Timer (-1 hr)",
      titleUr: "AC filters saaf karein aur 1 ghanta pehle off timer lagayen",
      detail: "Clean indoor filters reduce compressor strain. Switch off 1 hr before waking to ride residual cooling.",
      detailUr: "Saaf filter AC par extra load kam karta hai. Uthne se 1 ghanta pehle timer off kar dein.",
      effort: "Quick Win",
      tag: "badge-teal",
      kwhSaved: Math.round(sumKwh(acUnits) * 0.1 * 10) / 10,
    });
  }

  if (fans.length > 0) {
    const dcSaved = Math.round(
      fans.reduce((s, f) => s + ((f.watts - 35) * f.qty * f.hours * 30) / 1000, 0) * 10
    ) / 10;
    if (dcSaved > 5) {
      candidates.push({
        id: "dc-fans",
        title: "Swap 70W Fans for 35W BLDC Inverter Fans",
        titleUr: "70W pankhon ki jagah 35W Inverter fans lagayen",
        detail: "Cuts fan consumption nearly in half and doubles UPS/solar backup runtime during outages.",
        detailUr: "Pankhon ka bill aadha ho jata hai aur UPS backup bhi double chalta hai.",
        effort: "Upgrade",
        tag: "",
        kwhSaved: dcSaved,
      });
    }
  }

  if (heavyUnits.length > 0) {
    candidates.push({
      id: "shift-peak",
      title: "Shift Heavy Loads Off 6–10 PM Peak Hours",
      titleUr: "Iron, washer aur motor sham 6–10 peak ke baad chalayen",
      detail: "Batch ironing, laundry, and water pumping outside evening peak hours to reduce heat and ToU load.",
      detailUr: "Iron, paani wali motor aur washing machine batch karke subah ya off-peak time mein chalayen.",
      effort: "Habit",
      tag: "badge-teal",
      kwhSaved: Math.max(8, Math.round(sumKwh(heavyUnits) * 0.25 * 10) / 10),
    });
  }

  if (fridgeUnits.length > 0) {
    candidates.push({
      id: "fridge-seal",
      title: "Space Fridge 15cm Off Wall & Check Gasket",
      titleUr: "Fridge deewar se door rakhein aur door seal check karein",
      detail: "Clear airflow and tight door seals prevent continuous compressor cycling.",
      detailUr: "Hawa ki jagah aur theek rubber seal se compressor kam chalta hai.",
      effort: "Quick Win",
      tag: "badge-teal",
      kwhSaved: Math.round(sumKwh(fridgeUnits) * 0.14 * 10) / 10,
    });
  }

  if (standbyUnits.length > 0) {
    candidates.push({
      id: "cut-standby",
      title: "Cut Standby / Phantom Draw Overnight",
      titleUr: "Raat ko TV box, charger aur microwave ki standby off karein",
      detail: "TV boxes, chargers, and idle adapters quietly consume 10–25 kWh every month when left live.",
      detailUr: "Socket on rehne se chargers, TV box aur microwave chup chap 10–25 units/mahina zaya karte hain.",
      effort: "Quick Win",
      tag: "badge-teal",
      kwhSaved: Math.max(6, Math.round((sumKwh(standbyUnits) * 0.28 + 6) * 10) / 10),
    });
  }

  if (lights.length > 0) {
    candidates.push({
      id: "led-daylight",
      title: "Use Daylight & Switch Off Empty Rooms",
      titleUr: "Din mein qudrati roshni aur khaali kamron ki lights band",
      detail: "Opening curtains and running 9W LEDs eliminates avoidable daytime lighting load.",
      detailUr: "Purani tube lights ya CFL hata kar 9W LEDs lagayen aur din mein parde kholein.",
      effort: "Quick Win",
      tag: "badge-teal",
      kwhSaved: Math.max(4, Math.round(sumKwh(lights) * 0.35 * 10) / 10),
    });
  }

  const ranked = candidates
    .map((item) => {
      const reducedUnits = Math.max(0, totalKwh - item.kwhSaved);
      const afterBill = calculateBillFromUnits(reducedUnits, opts);
      return {
        ...item,
        pkrSaved: Math.max(0, bill.totalPkr - afterBill.totalPkr),
        slabDrop: afterBill.slabLabel !== bill.slabLabel ? afterBill.slabLabel : null,
      };
    })
    .filter((i) => i.kwhSaved > 0)
    .sort((a, b) => b.pkrSaved - a.pkrSaved);

  return { ranked, totalKwh, bill };
}

let cachedAdvice = { text: "", mode: "demo" };

export function renderSavingsTab(container, ctx) {
  const { state, saveState, showToast, onEstimateChange } = ctx;
  const isUr = state.language === "roman-ur";
  const { ranked, totalKwh, bill } = buildRankedSavings(state);

  const appliedIds = new Set(state.appliedSavingIds || []);
  const totalSimKwhSaved = ranked
    .filter((r) => appliedIds.has(r.id))
    .reduce((sum, r) => sum + r.kwhSaved, 0);

  const projectedKwh = Math.max(0, totalKwh - totalSimKwhSaved);
  const projectedBill = calculateBillFromUnits(projectedKwh, {
    protectedEligible: state.protectedEligible,
    fcaPerUnit: state.fcaPerUnit,
  });
  const totalSimPkrSaved = Math.max(0, bill.totalPkr - projectedBill.totalPkr);
  const maxPossibleSaved = ranked.slice(0, 3).reduce((s, r) => s + r.pkrSaved, 0);

  const cardsHtml =
    ranked.length === 0
      ? `<div class="empty-state">Enable appliances in <strong>Bill Calc</strong> to unlock ranked saving actions.</div>`
      : ranked
          .map((item, idx) => {
            const isApplied = appliedIds.has(item.id);
            return `
              <div class="saving-card ${isApplied ? "is-applied" : ""}">
                <div class="saving-head">
                  <div style="display:flex;gap:12px;align-items:flex-start;">
                    <div class="saving-rank">${idx + 1}</div>
                    <div>
                      <div style="font-weight:700;font-size:0.95rem;line-height:1.3;">${isUr ? item.titleUr : item.title}</div>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                        <span class="badge ${item.tag}">${item.effort}</span>
                        <span class="badge num">-${item.kwhSaved} kWh</span>
                        ${item.slabDrop ? `<span class="badge badge-teal">Drops to ${item.slabDrop}</span>` : ""}
                      </div>
                    </div>
                  </div>
                  <div class="saving-amount">
                    -${formatPkr(item.pkrSaved)}
                    <div style="font-size:0.68rem;color:var(--text-dim);font-weight:500;">/ month</div>
                  </div>
                </div>
                <p style="margin:0;font-size:0.84rem;color:var(--text-muted);line-height:1.48;">
                  ${isUr ? item.detailUr : item.detail}
                </p>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:2px;">
                  <span class="num" style="font-size:0.75rem;color:var(--text-dim);">~${formatPkr(item.pkrSaved * 12)} / year</span>
                  <button class="btn btn-sm ${isApplied ? "btn-primary" : ""}" data-sim-toggle="${item.id}" type="button">
                    ${isApplied ? "✓ Applied" : "Simulate"}
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

  container.innerHTML = `
    <!-- Single Hero Savings KPI -->
    <div class="card card-hero is-teal">
      <div class="card-head">
        <div>
          <div class="eyebrow">${isUr ? "Bachat Simulator" : "Ranked Savings Impact"}</div>
          <h2 class="card-title">${isUr ? "Top Monthly Savings" : "Highest PKR Savings First"}</h2>
        </div>
        <button id="reset-sims" class="btn btn-sm btn-ghost" type="button" ${appliedIds.size === 0 ? "disabled" : ""}>Reset</button>
      </div>

      <div class="hero-stat-row">
        <div>
          <div class="hero-stat-label">${appliedIds.size > 0 ? "Projected monthly savings" : "Potential from top 3 actions"}</div>
          <div class="hero-stat-value text-teal">${formatPkr(appliedIds.size > 0 ? totalSimPkrSaved : maxPossibleSaved)}</div>
        </div>
        <div class="hero-meta-pills">
          <span class="badge num">Now: ${formatPkr(bill.totalPkr)}</span>
          ${appliedIds.size > 0 ? `<span class="badge badge-teal num">After: ${formatPkr(projectedBill.totalPkr)}</span>` : ""}
          <span class="badge num">${appliedIds.size > 0 ? `-${Math.round(totalSimKwhSaved * 10) / 10} kWh` : `${ranked.length} ideas`}</span>
        </div>
      </div>

      <details class="drawer" style="margin-top:4px;box-shadow:none;">
        <summary style="padding:12px 14px;font-size:0.86rem;">
          <span class="drawer-summary-left">
            ${cachedAdvice.mode === "live" ? "Gemini Coach Note" : "AI Coach Note"}
            <span class="badge ${cachedAdvice.mode === "live" ? "badge-teal" : ""}">${cachedAdvice.mode === "live" ? "Live" : "Offline ready"}</span>
          </span>
          ${CHEVRON_SVG}
        </summary>
        <div class="drawer-body" style="padding:12px 14px;">
          <p style="margin:0 0 10px;font-size:0.85rem;color:var(--text-muted);line-height:1.5;">
            ${cachedAdvice.text || (isUr ? "Apne appliances ke hisaab se personalized tip lene ke liye button dabayen." : "Generate a short Karachi-specific coaching note tailored to your active appliances.")}
          </p>
          <button id="get-coach-btn" class="btn btn-sm btn-primary" type="button">Generate Coach Note</button>
        </div>
      </details>
    </div>

    <div class="stack" style="gap:12px;">
      ${cardsHtml}
    </div>
  `;

  container.querySelectorAll("[data-sim-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-sim-toggle");
      const list = new Set(state.appliedSavingIds || []);
      if (list.has(id)) list.delete(id);
      else list.add(id);
      state.appliedSavingIds = [...list];
      saveState();
      onEstimateChange();
      renderSavingsTab(container, ctx);
    });
  });

  const resetBtn = container.querySelector("#reset-sims");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.appliedSavingIds = [];
      saveState();
      onEstimateChange();
      renderSavingsTab(container, ctx);
      showToast("Cleared simulations");
    });
  }

  container.querySelector("#get-coach-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Thinking…`;
    try {
      const res = await fetch("/api/savings-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appliances: state.appliances.map((a) => ({
            ...a,
            kwh: a.enabled ? (a.watts * a.qty * a.hours * 30) / 1000 : 0,
          })),
          monthly_kwh: totalKwh,
          estimated_bill_pkr: bill.totalPkr,
          language: state.language,
        }),
      });
      const json = await res.json();
      cachedAdvice = {
        text: json.advice || "Try trimming your top cooling load first for the steepest slab reduction.",
        mode: json.mode || "demo",
      };
    } catch {
      cachedAdvice = {
        text: "Offline mode: setting your inverter AC to 26°C with a ceiling fan delivers the fastest monthly PKR drop.",
        mode: "demo",
      };
    }
    renderSavingsTab(container, ctx);
  });
}
