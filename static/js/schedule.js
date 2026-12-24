// Feature 1: Load-Shedding Schedule — Calm glass hero + collapsible reminders & custom editor

import { FEEDER_PRESETS } from "./data.js";

let countdownTimer = null;
const firedAlerts = new Set();

const CHEVRON_SVG = `<svg class="drawer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>`;

function parseMinutes(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function format12h(input) {
  let hRaw = 0;
  let m = 0;
  if (input instanceof Date) {
    hRaw = input.getHours();
    m = input.getMinutes();
  } else {
    [hRaw, m] = String(input || "00:00").split(":").map((n) => parseInt(n, 10) || 0);
  }
  const ampm = hRaw >= 12 ? "PM" : "AM";
  const h = hRaw % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

function formatDurationMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function slotIntervalsForToday(slots, nowDate) {
  const y = nowDate.getFullYear();
  const mo = nowDate.getMonth();
  const d = nowDate.getDate();

  return slots
    .map((slot) => {
      const startMin = parseMinutes(slot.start);
      const endMin = parseMinutes(slot.end);
      const start = new Date(y, mo, d, Math.floor(startMin / 60), startMin % 60, 0);
      const end = new Date(y, mo, d, Math.floor(endMin / 60), endMin % 60, 0);
      if (endMin <= startMin) end.setDate(end.getDate() + 1);
      return { ...slot, start, end, startMin, endMin };
    })
    .sort((a, b) => a.start - b.start);
}

export function getActiveFeeder(state) {
  const preset = FEEDER_PRESETS.find((f) => f.id === state.selectedFeederId) || FEEDER_PRESETS[0];
  if (preset.id === "custom") {
    return {
      ...preset,
      name: state.customFeederName || "My Home Feeder",
      slots: Array.isArray(state.customSlots) ? state.customSlots : [],
    };
  }
  return preset;
}

export function computePowerStatus(state, nowDate = new Date()) {
  const feeder = getActiveFeeder(state);
  const todayIntervals = slotIntervalsForToday(feeder.slots, nowDate);

  const yesterday = new Date(nowDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const overnightCarry = slotIntervalsForToday(feeder.slots, yesterday).find(
    (iv) => nowDate >= iv.start && nowDate < iv.end
  );

  const active = overnightCarry || todayIntervals.find((iv) => nowDate >= iv.start && nowDate < iv.end) || null;

  let nextSlot = null;
  if (!active) {
    nextSlot = todayIntervals.find((iv) => iv.start > nowDate) || null;
    if (!nextSlot && todayIntervals.length > 0) {
      const first = todayIntervals[0];
      nextSlot = {
        ...first,
        start: new Date(first.start.getTime() + 86400000),
        end: new Date(first.end.getTime() + 86400000),
        isTomorrow: true,
      };
    }
  }

  const totalOutageMins = feeder.slots.reduce((acc, s) => {
    let diff = parseMinutes(s.end) - parseMinutes(s.start);
    if (diff <= 0) diff += 1440;
    return acc + diff;
  }, 0);

  return {
    feeder,
    todayIntervals,
    isOutage: Boolean(active),
    activeSlot: active,
    nextSlot,
    countdownMs: active ? active.end - nowDate : nextSlot ? nextSlot.start - nowDate : 0,
    totalOutageHours: Math.round((totalOutageMins / 60) * 10) / 10,
  };
}

function maybeFireReminders(state, status, showToast) {
  if (status.isOutage || !status.nextSlot) return;
  const minsLeft = Math.ceil(status.countdownMs / 60000);
  const dayKey = new Date().toISOString().slice(0, 10);

  for (const c of [
    { enabled: state.reminders.before30, threshold: 30, label: "30 min" },
    { enabled: state.reminders.before15, threshold: 15, label: "15 min" },
  ]) {
    if (!c.enabled) continue;
    if (minsLeft <= c.threshold && minsLeft >= c.threshold - 1) {
      const alertKey = `${dayKey}-${status.feeder.id}-${status.nextSlot.id}-${c.threshold}`;
      if (firedAlerts.has(alertKey)) continue;
      firedAlerts.add(alertKey);
      const body = `Load-shedding in ${status.feeder.name} starts at ${format12h(status.nextSlot.start)} (~${minsLeft} min).`;
      showToast(`${c.label} Reminder: ${format12h(status.nextSlot.start)}`);
      if (state.reminders.browserEnabled && "Notification" in window && Notification.permission === "granted") {
        new Notification("Bijli Buddy — Outage Reminder", { body, icon: "/static/icon.svg" });
      }
    }
  }
}

export function renderScheduleTab(container, ctx) {
  const { state, saveState, showToast, onStatusTick } = ctx;
  const isUr = state.language === "roman-ur";
  const status = computePowerStatus(state);
  const now = new Date();
  const nowPct = ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100;

  const feederOptions = FEEDER_PRESETS.map(
    (f) => `<option value="${f.id}" ${f.id === state.selectedFeederId ? "selected" : ""}>${f.provider} — ${f.name}</option>`
  ).join("");

  const timelineSlotsHtml = status.feeder.slots
    .map((slot) => {
      const s = parseMinutes(slot.start);
      const e = parseMinutes(slot.end);
      if (e > s) {
        return `<div class="timeline-slot" style="left:${(s / 1440) * 100}%;width:${Math.max(((e - s) / 1440) * 100, 1)}%;" title="${format12h(slot.start)} – ${format12h(slot.end)}"></div>`;
      }
      return `
        <div class="timeline-slot" style="left:${(s / 1440) * 100}%;width:${((1440 - s) / 1440) * 100}%;"></div>
        <div class="timeline-slot" style="left:0%;width:${(e / 1440) * 100}%;"></div>
      `;
    })
    .join("");

  const slotRowsHtml =
    status.todayIntervals.length === 0
      ? `<div class="empty-state">${isUr ? "Aaj koi load-shedding slot set nahi hai." : "No outages scheduled for this feeder."}</div>`
      : status.todayIntervals
          .map((iv) => {
            const isActive = status.activeSlot && status.activeSlot.id === iv.id;
            const isNext = !status.isOutage && status.nextSlot && !status.nextSlot.isTomorrow && status.nextSlot.id === iv.id;
            const isPast = !isActive && iv.end <= now;
            const badge = isActive
              ? `<span class="badge badge-amber">${isUr ? "Abhi Band" : "Active"}</span>`
              : isNext
              ? `<span class="badge badge-teal">${isUr ? "Agla" : "Next"}</span>`
              : isPast
              ? `<span class="badge">${isUr ? "Guzar Gaya" : "Done"}</span>`
              : `<span class="badge">${isUr ? "Baad Mein" : "Later"}</span>`;

            const delBtn =
              state.selectedFeederId === "custom"
                ? `<button class="btn btn-sm btn-ghost" data-del-slot="${iv.id}" type="button" aria-label="Remove slot">✕</button>`
                : "";

            return `
              <div class="slot-row ${isActive ? "is-active" : ""} ${isNext ? "is-next" : ""} ${isPast ? "is-past" : ""}">
                <div>
                  <div class="slot-time">${format12h(iv.start)} — ${format12h(iv.end)}</div>
                  <div class="slot-meta">${escapeHtml(iv.note || "Scheduled rotation")}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">${badge}${delBtn}</div>
              </div>
            `;
          })
          .join("");

  const customEditorDrawer =
    state.selectedFeederId === "custom"
      ? `
        <details class="drawer" open>
          <summary>
            <span class="drawer-summary-left">${isUr ? "Custom Schedule Editor" : "Custom Schedule Editor"} <span class="badge badge-teal">Editable</span></span>
            ${CHEVRON_SVG}
          </summary>
          <div class="drawer-body">
            <div style="margin-bottom:10px;">
              <label class="field-label" for="custom-feeder-name">${isUr ? "Area / Feeder Name" : "Area / Feeder Label"}</label>
              <input id="custom-feeder-name" class="input" type="text" value="${escapeHtml(state.customFeederName)}" placeholder="e.g., Block 7 Gulistan-e-Jauhar" />
            </div>
            <div class="form-grid-3">
              <div>
                <label class="field-label" for="slot-start">Start</label>
                <input id="slot-start" class="input num" type="time" value="16:00" />
              </div>
              <div>
                <label class="field-label" for="slot-end">End</label>
                <input id="slot-end" class="input num" type="time" value="17:30" />
              </div>
              <div>
                <label class="field-label" for="slot-note">Note</label>
                <input id="slot-note" class="input" type="text" placeholder="Evening" />
              </div>
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button id="add-custom-slot" class="btn btn-primary btn-sm" type="button">+ Add Slot</button>
              <button id="save-custom-name" class="btn btn-sm" type="button">Save Name</button>
            </div>
          </div>
        </details>
      `
      : `
        <details class="drawer">
          <summary>
            <span class="drawer-summary-left">${isUr ? "Apna Feeder Schedule Banayein" : "Customize timings for your block"}</span>
            ${CHEVRON_SVG}
          </summary>
          <div class="drawer-body">
            <p class="card-desc" style="margin-bottom:12px;">${isUr ? "Preset timings sirf demo pattern hain. Exact street schedule ke liye clone karke edit karein." : "Preset feeders reflect typical Karachi & DISCO rotations. Clone this preset to edit times for your exact street."}</p>
            <button id="clone-to-custom" class="btn btn-sm btn-primary" type="button">Clone &amp; Customize</button>
          </div>
        </details>
      `;

  container.innerHTML = `
    <div class="grid-2">
      <!-- Left: Single Hero Countdown Card -->
      <div class="stack">
        <div class="card card-hero ${status.isOutage ? "is-amber" : "is-teal"}">
          <div class="card-head">
            <div>
              <div class="eyebrow">${escapeHtml(status.feeder.provider)} · ${escapeHtml(status.feeder.feeder)}</div>
              <h2 class="card-title">${escapeHtml(status.feeder.name)}</h2>
            </div>
            <span class="badge ${status.isOutage ? "badge-amber" : "badge-teal"}">
              ${status.isOutage ? (isUr ? "Band Hai" : "Outage Now") : isUr ? "Bijli On" : "Power On"}
            </span>
          </div>

          <div class="hero-stat-row">
            <div>
              <div class="hero-stat-label">
                ${
                  status.isOutage
                    ? isUr ? "Bijli wapas aane mein" : "Power restores in"
                    : status.nextSlot
                    ? isUr ? "Agli load-shedding mein" : `Next outage in${status.nextSlot.isTomorrow ? " (tomorrow)" : ""}`
                    : isUr ? "Koi outage nahi" : "No outages scheduled"
                }
              </div>
              <div id="sched-countdown-clock" class="countdown-clock ${status.isOutage ? "text-amber" : "text-teal"}">
                ${status.activeSlot || status.nextSlot ? formatDurationMs(status.countdownMs) : "--:--:--"}
              </div>
            </div>
            <div class="hero-meta-pills">
              <span class="badge num">${
                status.activeSlot
                  ? `Until ${format12h(status.activeSlot.end)}`
                  : status.nextSlot
                  ? `${format12h(status.nextSlot.start)} – ${format12h(status.nextSlot.end)}`
                  : "Clear today"
              }</span>
              <span class="badge num">${status.totalOutageHours}h / day</span>
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <label class="field-label" for="feeder-select">${isUr ? "Area / Feeder" : "Area / DISCO Feeder"}</label>
            <select id="feeder-select" class="select">${feederOptions}</select>
          </div>

          <div class="timeline-wrap">
            <div class="timeline-bar">
              ${timelineSlotsHtml}
              <div id="timeline-now-marker" class="timeline-now" style="left:${nowPct}%;"></div>
            </div>
            <div class="timeline-ticks">
              <span>12A</span><span>4A</span><span>8A</span><span>12P</span><span>4P</span><span>8P</span><span>12A</span>
            </div>
            <div class="timeline-legend">
              <span><i class="legend-dot" style="background:var(--accent);"></i>Power On</span>
              <span><i class="legend-dot" style="background:var(--amber);"></i>Outage</span>
              <span><i class="legend-dot" style="background:var(--text);"></i>Now</span>
            </div>
          </div>
        </div>

        <!-- Collapsible Outage Reminders -->
        <details class="drawer">
          <summary>
            <span class="drawer-summary-left">
              ${isUr ? "Outage Reminders" : "Outage Reminders"}
              <span class="badge badge-teal">${[state.reminders.before15 ? "15m" : null, state.reminders.before30 ? "30m" : null].filter(Boolean).join(", ") || "Off"}</span>
            </span>
            ${CHEVRON_SVG}
          </summary>
          <div class="drawer-body">
            <div class="stack" style="gap:10px;">
              <div class="toggle-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem;">${isUr ? "15 min pehle alert" : "15 minutes before outage"}</div>
                  <div style="font-size:0.75rem;color:var(--text-dim);">Charge phones &amp; save work</div>
                </div>
                <label class="switch">
                  <input id="rem-15" type="checkbox" ${state.reminders.before15 ? "checked" : ""} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem;">${isUr ? "30 min pehle alert" : "30 minutes before outage"}</div>
                  <div style="font-size:0.75rem;color:var(--text-dim);">Finish water motor or heavy load</div>
                </div>
                <label class="switch">
                  <input id="rem-30" type="checkbox" ${state.reminders.before30 ? "checked" : ""} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem;">${isUr ? "Browser Notifications" : "Browser Notifications"}</div>
                  <div style="font-size:0.75rem;color:var(--text-dim);">
                    ${
                      !("Notification" in window)
                        ? "Not supported — in-app toast active"
                        : Notification.permission === "granted"
                        ? "Enabled on this device"
                        : Notification.permission === "denied"
                        ? "Blocked in browser settings"
                        : "Toggle to allow system alerts"
                    }
                  </div>
                </div>
                <label class="switch">
                  <input id="rem-browser" type="checkbox" ${state.reminders.browserEnabled ? "checked" : ""} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="btn-row">
                <button id="test-alert-btn" class="btn btn-sm" type="button">Send Test Alert</button>
              </div>
            </div>
          </div>
        </details>
      </div>

      <!-- Right: Today's Slots + Customize Drawer -->
      <div class="stack">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="eyebrow">${escapeHtml(status.feeder.category)}</div>
              <h3 class="card-title">${isUr ? "Aaj ke Slots" : "Today's Schedule"}</h3>
            </div>
            <span class="badge num">${status.todayIntervals.length} slots</span>
          </div>
          <div class="slot-list">${slotRowsHtml}</div>
        </div>
        ${customEditorDrawer}
      </div>
    </div>
  `;

  container.querySelector("#feeder-select").addEventListener("change", (e) => {
    state.selectedFeederId = e.target.value;
    saveState();
    renderScheduleTab(container, ctx);
    onStatusTick();
    showToast(`Feeder set to ${getActiveFeeder(state).name}`);
  });

  container.querySelector("#rem-15").addEventListener("change", (e) => {
    state.reminders.before15 = e.target.checked;
    saveState();
    showToast(e.target.checked ? "15-min reminder enabled" : "15-min reminder off");
  });

  container.querySelector("#rem-30").addEventListener("change", (e) => {
    state.reminders.before30 = e.target.checked;
    saveState();
    showToast(e.target.checked ? "30-min reminder enabled" : "30-min reminder off");
  });

  container.querySelector("#rem-browser").addEventListener("change", async (e) => {
    if (!e.target.checked) {
      state.reminders.browserEnabled = false;
      saveState();
      showToast("Browser notifications paused");
      return;
    }
    if (!("Notification" in window)) {
      e.target.checked = false;
      showToast("Browser notifications unavailable — in-app toast stays active.");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    state.reminders.browserEnabled = perm === "granted";
    e.target.checked = perm === "granted";
    saveState();
    showToast(perm === "granted" ? "Browser alerts enabled" : "Permission blocked — using in-app toasts.");
  });

  container.querySelector("#test-alert-btn").addEventListener("click", () => {
    const s = computePowerStatus(state);
    const msg = s.nextSlot
      ? `Reminder preview: outage at ${format12h(s.nextSlot.start)} (${s.feeder.name}).`
      : `Reminder preview: alerts active for ${s.feeder.name}.`;
    showToast(msg);
    if (state.reminders.browserEnabled && "Notification" in window && Notification.permission === "granted") {
      new Notification("Bijli Buddy — Test Alert", { body: msg, icon: "/static/icon.svg" });
    }
  });

  const cloneBtn = container.querySelector("#clone-to-custom");
  if (cloneBtn) {
    cloneBtn.addEventListener("click", () => {
      const current = getActiveFeeder(state);
      state.customFeederName = `${current.name} (Custom)`;
      state.customSlots = current.slots.map((s, i) => ({ ...s, id: `c-${Date.now()}-${i}` }));
      state.selectedFeederId = "custom";
      saveState();
      renderScheduleTab(container, ctx);
      onStatusTick();
      showToast("Cloned into Custom Editor");
    });
  }

  const addBtn = container.querySelector("#add-custom-slot");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      const start = container.querySelector("#slot-start").value;
      const end = container.querySelector("#slot-end").value;
      const note = container.querySelector("#slot-note").value.trim() || "Custom outage";
      if (!start || !end) return showToast("Pick both start and end times.");
      state.customSlots.push({ id: `c-${Date.now()}`, start, end, note });
      saveState();
      renderScheduleTab(container, ctx);
      onStatusTick();
      showToast("Added custom outage slot");
    });
  }

  const saveNameBtn = container.querySelector("#save-custom-name");
  if (saveNameBtn) {
    saveNameBtn.addEventListener("click", () => {
      const val = container.querySelector("#custom-feeder-name").value.trim();
      if (val) state.customFeederName = val;
      saveState();
      renderScheduleTab(container, ctx);
      showToast("Feeder label saved");
    });
  }

  container.querySelectorAll("[data-del-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-del-slot");
      state.customSlots = state.customSlots.filter((s) => s.id !== id);
      saveState();
      renderScheduleTab(container, ctx);
      onStatusTick();
      showToast("Slot removed");
    });
  });

  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(() => {
    const live = computePowerStatus(state);
    onStatusTick();
    maybeFireReminders(state, live, showToast);

    const clockEl = document.getElementById("sched-countdown-clock");
    const markerEl = document.getElementById("timeline-now-marker");
    if (clockEl && (live.activeSlot || live.nextSlot)) {
      clockEl.textContent = formatDurationMs(live.countdownMs);
      clockEl.className = `countdown-clock ${live.isOutage ? "text-amber" : "text-teal"}`;
    }
    if (markerEl) {
      const d = new Date();
      markerEl.style.left = `${((d.getHours() * 60 + d.getMinutes()) / 1440) * 100}%`;
    }
  }, 1000);
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
