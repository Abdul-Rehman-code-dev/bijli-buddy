# ⚡ Bijli Buddy

**CodeStorm Karachi — Task 5 of 6: Power at Home / Energy Solutions**

A sharp, high-contrast, mobile-first utility web app built for Karachi & Pakistan households to track load-shedding, estimate monthly electricity bills by appliance and tariff slab, rank PKR-saving actions, and read paper/photo bills using server-side **Gemini Vision** with an instant **Demo / Offline Fallback**.

---

## Features

1. **Load-Shedding Schedule by Area + Reminders**
   - Realistic Karachi (**K-Electric**) and Pakistan DISCO (**LESCO, IESCO, HESCO**) feeder presets plus a **Custom Schedule Editor** (clone any preset or build your own street schedule, persisted locally).
   - Live second-by-second countdown to the next outage or restoration, 24-hour grid map with live `NOW` marker, today's slots, and **15 min / 30 min** local browser notification toggles (plus a one-tap **Test Alert** button).

2. **Appliance-Based Monthly Bill Estimator**
   - Add, edit, toggle, or delete home appliances (Inverter AC, Non-Inverter AC, Fridge, Fans, Lights, Iron, Washing Machine, Wi-Fi Router, Water Motor, TV, or quick-add presets / custom entries).
   - Real-time monthly `kWh`, 7-segment **tariff slab meter**, **Protected 200-unit cliff alert**, adjustable FCA/unit estimate, and full estimated PKR bill breakdown (base energy, fixed charge, FCA, QTA/FC surcharge, Electricity Duty 1.5%, GST 18%).

3. **Ranked Money-Saving Changes**
   - Dynamically ranked actions sorted by **highest estimated PKR saved/month** (including slab-drop savings!), tailored to your active appliance mix.
   - Interactive **Simulate Saving** toggles show projected bill, units saved, slab drop, and annual PKR impact immediately.
   - Optional server-side **AI Coach Note** with offline fallback.

4. **Bonus — Gemini Bill Photo Reader**
   - Snap a photo (`capture="environment"`), drag-and-drop, or upload a K-Electric / DISCO bill image.
   - Extracts **Provider, Consumer/Ref No., Billing Month, Units, Slab, Due Date, Payable Within/After Due Date, and Charge Breakdown** strictly on the FastAPI backend.
   - Plain-language explanation with instant **English / Roman Urdu** toggle + 3 built-in **Demo Sample Bills** for zero-quota offline testing.

---

## Security & Demo / Offline Fallback

- `GEMINI_API_KEY` lives **only** inside `.env` (gitignored via `.gitignore`) and is read strictly on the FastAPI backend (`app/config.py`). It is **never** sent to the browser, bundled into frontend JS, or exposed in `/api/health` or `/api/gemini-status`.
- `GET /api/gemini-status` returns safe runtime diagnostics: `{ configured, live_ready, model, last_error_code }`.
- Every live Gemini call logs its status code, model name, and redacted error summary to Uvicorn stdout for fast debugging.
- If the API key is missing, restricted, rate-limited, quota-exhausted, or network is unreachable, Bijli Buddy automatically falls back to **Demo / Offline Mode**, surfaces a compact **Scan Diagnostics** bar with a **Retry Live Scan** button, and keeps every workflow demoable.

---

## Quick Start (Python / FastAPI)

This project uses Python **FastAPI + Uvicorn** with a zero-build modular frontend (`static/`), so there is no `npm install` needed.

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

*(Recommended: create a virtual environment first with `python -m venv .venv` and activate it.)*

### 2. Configure `.env`
Copy `.env.example` to `.env` if you don't already have one, and set your key (no angle brackets or quotes):
```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=8000
GEMINI_MODEL=gemini-2.5-flash
```

### 3. Run the server
```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Open: **http://127.0.0.1:8000**

---

## Project Structure

```text
bijli-buddy/
├── app/
│   ├── main.py             # FastAPI endpoints & static SPA serving
│   ├── config.py           # Server-side .env loader (never leaks secrets)
│   ├── gemini_service.py   # google-genai Vision extraction + Demo fallback
│   └── sample_data.py      # Realistic K-Electric / LESCO demo bills
├── static/
│   ├── index.html          # Mobile-first utility shell
│   ├── styles.css          # High-contrast switchgear design system
│   ├── manifest.json       # PWA manifest
│   ├── icon.svg            # App icon
│   └── js/
│       ├── app.js          # Tab routing, state persistence, EN/Roman Urdu sync
│       ├── data.js         # Feeder presets, appliance catalog, slab calculator
│       ├── schedule.js     # Live countdown, 24h timeline, reminders, custom editor
│       ├── estimator.js    # Appliance CRUD, real-time kWh & PKR slab estimator
│       ├── savings.js      # Ranked PKR-savings engine & simulation toggles
│       └── scanner.js      # Bill Photo Reader UI + Gemini/Demo flow
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

---

## Submission Block — Problem Statement & Proposed Solution

> **Problem Statement**
> Households in Karachi and across Pakistan deal with unpredictable load-shedding windows, confusing electricity tariff slabs (including the steep 200-unit Protected cliff), and dense paper bills filled with adjustments like FCA, QTA, and surcharges. Families rarely know which outage hits next, which appliance is pushing them into a higher slab, or which single habit change saves the most PKR each month.
>
> **Proposed Solution**
> **Bijli Buddy** is a sharp, mobile-first home energy utility built for Pakistan. It unifies four everyday actions in one high-contrast tool: (1) feeder-based load-shedding schedules with a live countdown, 24-hour map, custom editor, and local 15/30-minute reminders; (2) a real-time appliance-based bill estimator modeled on NEPRA / K-Electric residential slabs with cliff warnings; (3) a ranked money-saving simulator sorted by highest monthly PKR reduction; and (4) a server-side **Gemini Vision Bill Photo Reader** that extracts key bill fields and explains them in plain **English or Roman Urdu**, backed by a full **Demo / Offline Fallback** so it works reliably even without live quota or connectivity.

---

*Note: Preset feeder schedules and residential tariff slab figures are estimates for planning and demonstration. Always verify final payable amounts and exact outage timings against your utility provider (K-Electric / DISCO).*
