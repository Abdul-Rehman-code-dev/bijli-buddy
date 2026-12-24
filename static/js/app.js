// Bijli Buddy SPA orchestrator — Dual-theme glass persistence + Gemini status check

import { I18N, STORAGE_KEYS, getDefaultState } from "./data.js";
import { computePowerStatus, renderScheduleTab } from "./schedule.js";
import { renderEstimatorTab } from "./estimator.js";
import { buildRankedSavings, renderSavingsTab } from "./savings.js";
import { renderScannerTab } from "./scanner.js";

const THEME_KEY = "bijli_buddy_theme";
let toastTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultState(),
      ...parsed,
      reminders: { ...getDefaultState().reminders, ...(parsed.reminders || {}) },
    };
  } catch {
    return getDefaultState();
  }
}

const state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function getTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "dark" ? "#0B1120" : "#F4F7FA");
}

function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function updateGlobalHeaderStatus() {
  const status = computePowerStatus(state);
  const pill = document.getElementById("global-status-pill");
  const text = document.getElementById("global-status-text");
  const dict = I18N[state.language] || I18N.en;
  if (pill && text) {
    pill.className = `status-pill ${status.isOutage ? "is-outage" : "is-on"}`;
    text.textContent = status.isOutage ? dict.outage_now : dict.grid_on;
  }
}

function updateI18nChrome() {
  const dict = I18N[state.language] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  const langLabel = document.getElementById("lang-toggle-label");
  if (langLabel) langLabel.textContent = state.language === "roman-ur" ? "UR" : "EN";
}

function updateSavingsBadge() {
  const badge = document.getElementById("nav-save-badge");
  if (!badge) return;
  badge.textContent = String(buildRankedSavings(state).ranked.length);
}

function setLanguage(lang) {
  state.language = lang === "roman-ur" ? "roman-ur" : "en";
  saveState();
  updateI18nChrome();
  updateGlobalHeaderStatus();
  renderAllTabs();
}

async function refreshGeminiStatus() {
  const label = document.getElementById("backend-mode-label");
  if (!label) return;
  try {
    const res = await fetch("/api/gemini-status");
    const json = await res.json();
    if (!json.configured) {
      label.textContent = "Demo mode (no API key)";
      label.style.color = "var(--amber-text)";
    } else if (json.live_ready === true) {
      label.textContent = `Gemini live (${json.model})`;
      label.style.color = "var(--accent-text)";
    } else if (json.live_ready === false) {
      label.textContent = `Fallback active (${json.last_error_code || "error"})`;
      label.style.color = "var(--amber-text)";
    } else {
      label.textContent = `API ready · ${json.model}`;
      label.style.color = "var(--accent-text)";
    }
  } catch {
    label.textContent = "Offline · Demo ready";
    label.style.color = "var(--amber-text)";
  }
}

const ctx = {
  state,
  saveState,
  showToast,
  setLanguage,
  refreshGeminiStatus,
  onStatusTick: updateGlobalHeaderStatus,
  onEstimateChange: updateSavingsBadge,
};

function renderTab(tabName) {
  if (tabName === "schedule") renderScheduleTab(document.getElementById("tab-schedule"), ctx);
  if (tabName === "estimator") renderEstimatorTab(document.getElementById("tab-estimator"), ctx);
  if (tabName === "savings") renderSavingsTab(document.getElementById("tab-savings"), ctx);
  if (tabName === "scanner") renderScannerTab(document.getElementById("tab-scanner"), ctx);
}

function renderAllTabs() {
  renderTab("schedule");
  renderTab("estimator");
  renderTab("savings");
  renderTab("scanner");
  updateSavingsBadge();
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-tab") === tabName);
  });
  renderTab(tabName);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function init() {
  updateI18nChrome();
  updateGlobalHeaderStatus();
  renderAllTabs();
  refreshGeminiStatus();

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  document.getElementById("global-status-pill").addEventListener("click", () => switchTab("schedule"));

  document.getElementById("lang-toggle").addEventListener("click", () => {
    setLanguage(state.language === "en" ? "roman-ur" : "en");
    showToast(state.language === "roman-ur" ? "Language: Roman Urdu" : "Language: English");
  });

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = getTheme() === "light" ? "dark" : "light";
    setTheme(next);
    showToast(next === "dark" ? "Dark Glass theme" : "Light Glass theme");
  });
}

init();
