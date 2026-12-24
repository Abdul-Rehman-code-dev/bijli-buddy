// Karachi / Pakistan feeder presets, appliance presets, tariff slab engine, and i18n copy.

export const STORAGE_KEYS = {
  STATE: "bijli_buddy_state_v1",
};

export const I18N = {
  en: {
    tagline: "Home Power Utility",
    nav_schedule: "Schedule",
    nav_calc: "Bill Calc",
    nav_save: "Save PKR",
    nav_scan: "Bill AI",
    grid_on: "Power On",
    outage_now: "Outage",
  },
  "roman-ur": {
    tagline: "Ghar ki Bijli Utility",
    nav_schedule: "Schedule",
    nav_calc: "Bill Hisaab",
    nav_save: "Bachat PKR",
    nav_scan: "Bill AI",
    grid_on: "Bijli On",
    outage_now: "Band Hai",
  },
};

// Realistic Karachi K-Electric + Pakistan DISCO feeder presets
// Times use 24h "HH:MM" local strings.
export const FEEDER_PRESETS = [
  {
    id: "ke-gulshan-b13",
    provider: "K-Electric",
    name: "Gulshan-e-Iqbal (Block 13D)",
    feeder: "FDR-GUL-13D",
    category: "High Loss • Scheduled",
    slots: [
      { id: "s1", start: "02:00", end: "03:30", note: "Night rotation" },
      { id: "s2", start: "09:30", end: "11:00", note: "Morning feeder cut" },
      { id: "s3", start: "15:00", end: "17:00", note: "Afternoon peak cut" },
      { id: "s4", start: "21:30", end: "23:00", note: "Evening load control" },
    ],
  },
  {
    id: "ke-north-nazimabad",
    provider: "K-Electric",
    name: "North Nazimabad (Block H)",
    feeder: "FDR-NNZ-08H",
    category: "Medium Loss",
    slots: [
      { id: "s1", start: "08:00", end: "09:30", note: "Morning slot" },
      { id: "s2", start: "14:00", end: "15:30", note: "Midday slot" },
      { id: "s3", start: "20:00", end: "21:30", note: "Night slot" },
    ],
  },
  {
    id: "ke-pechs-exempt",
    provider: "K-Electric",
    name: "PECHS / Clifton (Low Loss)",
    feeder: "FDR-CLF-02A",
    category: "Exempt • Maintenance Only",
    slots: [
      { id: "s1", start: "06:00", end: "06:45", note: "Routine grid swap" },
    ],
  },
  {
    id: "ke-korangi-ind",
    provider: "K-Electric",
    name: "Korangi (Crossing / Sector 32)",
    feeder: "FDR-KRG-32C",
    category: "Heavy Schedule",
    slots: [
      { id: "s1", start: "01:00", end: "03:00", note: "Night cut" },
      { id: "s2", start: "07:00", end: "09:00", note: "Morning cut" },
      { id: "s3", start: "13:00", end: "15:00", note: "Afternoon cut" },
      { id: "s4", start: "18:30", end: "20:30", note: "Peak evening cut" },
      { id: "s5", start: "23:00", end: "00:30", note: "Late night cut" },
    ],
  },
  {
    id: "ke-malir-cantt",
    provider: "K-Electric",
    name: "Malir Halt / Model Colony",
    feeder: "FDR-MLR-05M",
    category: "Medium Loss",
    slots: [
      { id: "s1", start: "05:30", end: "07:00", note: "Early morning slot" },
      { id: "s2", start: "12:00", end: "13:30", note: "Midday slot" },
      { id: "s3", start: "17:30", end: "19:00", note: "Sunset slot" },
    ],
  },
  {
    id: "lesco-lahore-jt",
    provider: "LESCO",
    name: "Lahore — Johar Town (Block G)",
    feeder: "LSC-JT-G04",
    category: "Urban Feeder",
    slots: [
      { id: "s1", start: "10:00", end: "11:00", note: "Morning rotation" },
      { id: "s2", start: "16:00", end: "17:00", note: "Evening rotation" },
      { id: "s3", start: "22:00", end: "23:00", note: "Night rotation" },
    ],
  },
  {
    id: "iesco-isb-f10",
    provider: "IESCO",
    name: "Islamabad — Sector F-10",
    feeder: "ISC-F10-02",
    category: "Low Loss Feeder",
    slots: [
      { id: "s1", start: "11:00", end: "12:00", note: "Scheduled maintenance" },
    ],
  },
  {
    id: "hesco-hyd-latifabad",
    provider: "HESCO",
    name: "Hyderabad — Latifabad Unit 7",
    feeder: "HSC-LTF-07",
    category: "High Loss • Scheduled",
    slots: [
      { id: "s1", start: "04:00", end: "06:00", note: "Dawn slot" },
      { id: "s2", start: "10:30", end: "12:30", note: "Noon slot" },
      { id: "s3", start: "16:30", end: "18:30", note: "Evening slot" },
      { id: "s4", start: "22:00", end: "23:30", note: "Night slot" },
    ],
  },
  {
    id: "custom",
    provider: "Custom",
    name: "Custom Area / Feeder",
    feeder: "MY-FEEDER",
    category: "Editable Schedule",
    slots: [
      { id: "c1", start: "11:00", end: "12:30", note: "Custom slot 1" },
      { id: "c2", start: "19:00", end: "20:30", note: "Custom slot 2" },
    ],
  },
];

// Default Karachi home appliances
export const DEFAULT_APPLIANCES = [
  { id: "inv-ac", name: "Inverter AC (1.5 Ton)", category: "cooling", watts: 950, qty: 1, hours: 6, enabled: true },
  { id: "old-ac", name: "Non-Inverter AC (1.5 Ton)", category: "cooling", watts: 1800, qty: 1, hours: 4, enabled: false },
  { id: "fridge", name: "Refrigerator (Inverter)", category: "essential", watts: 130, qty: 1, hours: 14, enabled: true },
  { id: "fans", name: "Ceiling Fans", category: "cooling", watts: 70, qty: 3, hours: 12, enabled: true },
  { id: "lights", name: "LED Bulbs (12W)", category: "lighting", watts: 12, qty: 6, hours: 6, enabled: true },
  { id: "iron", name: "Electric Iron", category: "heavy", watts: 1200, qty: 1, hours: 0.4, enabled: true },
  { id: "washer", name: "Washing Machine", category: "heavy", watts: 500, qty: 1, hours: 0.6, enabled: true },
  { id: "router", name: "Wi-Fi Router & ONT", category: "standby", watts: 15, qty: 1, hours: 24, enabled: true },
  { id: "motor", name: "Water Pump Motor (1 HP)", category: "heavy", watts: 750, qty: 1, hours: 0.5, enabled: true },
  { id: "tv", name: "LED TV + Set-top Box", category: "standby", watts: 85, qty: 1, hours: 4, enabled: true },
];

export const QUICK_ADD_CATALOG = [
  { name: "Inverter AC (1 Ton)", category: "cooling", watts: 750, qty: 1, hours: 5 },
  { name: "Non-Inverter AC (1.5T)", category: "cooling", watts: 1800, qty: 1, hours: 4 },
  { name: "Deep Freezer", category: "essential", watts: 180, qty: 1, hours: 14 },
  { name: "Microwave Oven", category: "heavy", watts: 1200, qty: 1, hours: 0.25 },
  { name: "UPS Charging Loss", category: "standby", watts: 140, qty: 1, hours: 4 },
  { name: "Gaming PC / Workstation", category: "heavy", watts: 420, qty: 1, hours: 4 },
  { name: "DC Inverter Fan (35W)", category: "cooling", watts: 35, qty: 1, hours: 12 },
  { name: "Electric Kettle", category: "heavy", watts: 1500, qty: 1, hours: 0.2 },
];

// NEPRA / K-Electric / DISCO estimated residential base tariff slabs (PKR/kWh)
export const PROTECTED_SLABS = [
  { max: 100, rate: 10.54, fixed: 200, label: "1–100 (Protected)" },
  { max: 200, rate: 13.01, fixed: 300, label: "101–200 (Protected)" },
];

export const NON_PROTECTED_SLABS = [
  { max: 100, rate: 22.44, fixed: 275, label: "1–100" },
  { max: 200, rate: 28.91, fixed: 300, label: "101–200" },
  { max: 300, rate: 33.10, fixed: 350, label: "201–300" },
  { max: 400, rate: 36.46, fixed: 400, label: "301–400" },
  { max: 500, rate: 38.95, fixed: 500, label: "401–500" },
  { max: 600, rate: 40.22, fixed: 675, label: "501–600" },
  { max: 700, rate: 41.85, fixed: 675, label: "601–700" },
  { max: Infinity, rate: 47.20, fixed: 675, label: "700+" },
];

/**
 * Compute estimated monthly Pakistani residential electricity bill.
 * Includes base energy rate, fixed charges, typical FCA/QTA/FC surcharge estimates,
 * Electricity Duty (1.5%), and GST (18%).
 */
export function calculateBillFromUnits(unitsRaw, options = {}) {
  const units = Math.max(0, Math.round(unitsRaw * 10) / 10);
  const fcaPerUnit = options.fcaPerUnit ?? 4.2; // Variable monthly estimate
  const qtaFcPerUnit = options.qtaFcPerUnit ?? 4.5; // QTA + FC surcharge estimate
  const isProtectedEligible = Boolean(options.protectedEligible && units <= 200);

  if (units <= 0) {
    return {
      units: 0,
      isProtected: isProtectedEligible,
      slabLabel: "0 units",
      slabIndex: 0,
      baseRate: 0,
      energyCharge: 0,
      fixedCharge: 0,
      fcaCharge: 0,
      qtaFcCharge: 0,
      duty: 0,
      gst: 0,
      totalPkr: 0,
      effectivePerUnit: 0,
      nextSlabAt: 100,
      unitsToNextSlab: 100,
      lostProtectedCliff: false,
    };
  }

  const table = isProtectedEligible ? PROTECTED_SLABS : NON_PROTECTED_SLABS;
  let slabIdx = table.findIndex((s) => units <= s.max);
  if (slabIdx === -1) slabIdx = table.length - 1;
  const slab = table[slabIdx];

  // Pakistan residential bills apply the reached slab rate on monthly units
  // (previous slab relief removed above 200 for non-protected in most cases).
  const energyCharge = Math.round(units * slab.rate);
  const fixedCharge = slab.fixed;
  const fcaCharge = Math.round(units * fcaPerUnit);
  const qtaFcCharge = Math.round(units * qtaFcPerUnit);
  const subtotal = energyCharge + fixedCharge + fcaCharge + qtaFcCharge;
  const duty = Math.round((energyCharge + fcaCharge) * 0.015);
  const gst = Math.round((subtotal + duty) * 0.18);
  const totalPkr = subtotal + duty + gst;

  const nextSlabAt = slab.max === Infinity ? null : slab.max;
  const unitsToNextSlab = nextSlabAt === null ? null : Math.max(0, Math.round((nextSlabAt - units) * 10) / 10);
  const lostProtectedCliff = Boolean(options.protectedEligible && units > 200);

  // Visual 7-segment index for meter bar
  const visualSlabIndex =
    units <= 100 ? 0
    : units <= 200 ? 1
    : units <= 300 ? 2
    : units <= 400 ? 3
    : units <= 500 ? 4
    : units <= 600 ? 5
    : 6;

  return {
    units,
    isProtected: isProtectedEligible,
    slabLabel: slab.label,
    slabIndex: visualSlabIndex,
    baseRate: slab.rate,
    energyCharge,
    fixedCharge,
    fcaCharge,
    qtaFcCharge,
    duty,
    gst,
    totalPkr,
    effectivePerUnit: units > 0 ? Math.round((totalPkr / units) * 10) / 10 : 0,
    nextSlabAt,
    unitsToNextSlab,
    lostProtectedCliff,
  };
}

export function applianceMonthlyKwh(app) {
  if (!app || !app.enabled) return 0;
  return (Number(app.watts || 0) * Number(app.qty || 0) * Number(app.hours || 0) * 30) / 1000;
}

export function formatPkr(amount) {
  return `Rs. ${Math.round(Number(amount || 0)).toLocaleString("en-PK")}`;
}

export function getDefaultState() {
  return {
    language: "en",
    selectedFeederId: FEEDER_PRESETS[0].id,
    customSlots: structuredClone(FEEDER_PRESETS[FEEDER_PRESETS.length - 1].slots),
    customFeederName: "My Home Feeder",
    reminders: {
      before15: true,
      before30: false,
      browserEnabled: false,
    },
    protectedEligible: false,
    fcaPerUnit: 4.2,
    appliances: structuredClone(DEFAULT_APPLIANCES),
    appliedSavingIds: [],
  };
}
