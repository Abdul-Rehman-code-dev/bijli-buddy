"""Realistic demo bills and presets for offline/fallback testing."""

from __future__ import annotations
from typing import Any

DEMO_BILLS: list[dict[str, Any]] = [
    {
        "id": "ke-gulshan-high",
        "label": "K-Electric — Gulshan (382 Units)",
        "provider": "K-Electric (KE)",
        "badge": "Non-Protected • High Slab",
        "consumer_ref": "0400028491736",
        "account_no": "KE-88412039",
        "billing_month": "June 2026",
        "units_consumed": 382,
        "tariff_category": "A1-R (Residential — Non-Protected)",
        "slab_label": "301 – 400 units",
        "due_date": "18 Jul 2026",
        "payable_within_due_date": 21460,
        "payable_after_due_date": 23180,
        "breakdown": [
            {"label": "Energy Charges (Base Slab)", "amount_pkr": 13928},
            {"label": "Fixed Charges", "amount_pkr": 400},
            {"label": "Fuel Cost Adjustment (FCA)", "amount_pkr": 1910},
            {"label": "Quarterly Tariff Adj. (QTA) & FC Surcharge", "amount_pkr": 1820},
            {"label": "GST (18%) + Electricity Duty", "amount_pkr": 3402},
        ],
        "peak_offpeak_note": "Single-phase meter. No ToU meter detected, so flat progressive slab billing applies.",
        "explanations": {
            "en": {
                "summary": "You used 382 units, which places your home in the 301–400 Non-Protected slab. About 35% of your bill comes from taxes, FCA, and quarterly adjustments on top of base electricity.",
                "why_high": "You are 82 units above the 300-unit mark. Cutting ~85 units next month can pull you down a full slab and lower both your base rate and percentage-based GST.",
                "quick_actions": [
                    "Set your inverter AC to 26°C instead of 22°C and pair it with a ceiling fan — saves ~45–65 units/month.",
                    "Shift ironing, washing machine, and water motor use off hot afternoon peaks (6–10 PM) to keep heat and load lower.",
                    "Unplug standby TV boxes, microwave displays, and phone chargers overnight."
                ],
            },
            "roman-ur": {
                "summary": "Is mahine aap ne 382 units use kiye hain, jis ki wajah se aap 301–400 Non-Protected slab mein aa gaye hain. Bill ka taqreeban 35% hissa taxes, FCA aur extra adjustments par gaya hai.",
                "why_high": "Aap 300 units ki limit se 82 units upar hain. Agar agle mahine ~85 units kam kar dein to aap neechay wale slab mein wapas aa sakte hain aur GST bhi kam hoga.",
                "quick_actions": [
                    "Inverter AC ko 22°C ki jagah 26°C par chalayen aur saath pankha on rakhein — har mahine 45–65 units bach sakte hain.",
                    "Iron, washing machine aur paani wali motor sham 6 se raat 10 ke ilawa subah ya din mein chalayen.",
                    "Raat ko TV box, charger aur microwave ki standby power off kar dein."
                ],
            },
        },
    },
    {
        "id": "ke-clifton-ac",
        "label": "K-Electric — PECHS (564 Units)",
        "provider": "K-Electric (KE)",
        "badge": "Heavy AC Summer Bill",
        "consumer_ref": "0400051738294",
        "account_no": "KE-55920144",
        "billing_month": "July 2026",
        "units_consumed": 564,
        "tariff_category": "A1-R (Residential — Non-Protected)",
        "slab_label": "501 – 600 units",
        "due_date": "14 Aug 2026",
        "payable_within_due_date": 34890,
        "payable_after_due_date": 37680,
        "breakdown": [
            {"label": "Energy Charges (Base Slab)", "amount_pkr": 22684},
            {"label": "Fixed Charges", "amount_pkr": 675},
            {"label": "Fuel Cost Adjustment (FCA)", "amount_pkr": 2820},
            {"label": "QTA & FC Surcharge", "amount_pkr": 2910},
            {"label": "GST (18%) + Electricity Duty + TV Fee", "amount_pkr": 5801},
        ],
        "peak_offpeak_note": "If you have a 3-phase ToU meter, heavy load during peak hours (6 PM–10 PM) carries a higher unit rate.",
        "explanations": {
            "en": {
                "summary": "At 564 units, your home sits in the expensive 501–600 slab with Rs. 675 fixed charges. Late payment adds Rs. 2,790 in surcharges — pay before 14 Aug 2026.",
                "why_high": "Cooling almost certainly drives 55–65% of this bill. Running two ACs or a non-inverter AC overnight pushes total units past 500 quickly.",
                "quick_actions": [
                    "Clean AC indoor filters every 2 weeks and keep doors/curtains shut during afternoon sun.",
                    "Use AC timer to switch off 1 hour before waking up — room stays cool on ceiling fan alone.",
                    "Service or upgrade any 8+ year-old non-inverter AC or fridge gasket leaking cold air."
                ],
            },
            "roman-ur": {
                "summary": "564 units ki wajah se aapka ghar mehngay 501–600 slab mein hai aur fixed charge bhi Rs. 675 laga hai. Due date (14 Aug 2026) ke baad pay karne par Rs. 2,790 extra fine lagay ga.",
                "why_high": "Is bill ka 55–65% hissa AC ki wajah se hai. Do ACs ya purana non-inverter AC raat bhar chalane se units tezi se 500 cross kar jate hain.",
                "quick_actions": [
                    "Har 2 haftay baad AC ka filter saaf karein aur dopehar ko parde band rakhein.",
                    "Subah uthne se 1 ghanta pehle AC ka timer off laga dein — pankhe se kamra thanda rahega.",
                    "Agar purana non-inverter AC ya fridge ki rubber seal kharab hai to usay check karwayen."
                ],
            },
        },
    },
    {
        "id": "lesco-protected-edge",
        "label": "LESCO — Near 200 Cliff (214 Units)",
        "provider": "LESCO (WAPDA)",
        "badge": "Cliff Warning • 214 Units",
        "consumer_ref": "14 11214 0983421 U",
        "account_no": "LSC-9043182",
        "billing_month": "May 2026",
        "units_consumed": 214,
        "tariff_category": "A1-A (Residential — Just Crossed 200)",
        "slab_label": "201 – 300 units",
        "due_date": "22 Jun 2026",
        "payable_within_due_date": 9840,
        "payable_after_due_date": 10630,
        "breakdown": [
            {"label": "Energy Charges (Base Slab)", "amount_pkr": 7083},
            {"label": "Fixed Charges", "amount_pkr": 350},
            {"label": "Fuel Price Adjustment (FPA)", "amount_pkr": 685},
            {"label": "QTA & FC Surcharge", "amount_pkr": 622},
            {"label": "GST (18%) + Electricity Duty", "amount_pkr": 1100},
        ],
        "peak_offpeak_note": "Just 14 units over the 200-unit protected threshold! Crossing 200 forfeits Protected tariff rates for 6 months.",
        "explanations": {
            "en": {
                "summary": "Critical warning: you crossed the 200-unit threshold by just 14 units (214 total). Losing Protected status dramatically spikes your effective rate per unit.",
                "why_high": "The extra 14 units likely came from just 1 extra hour/day of iron, geyser, or AC use. Staying ≤200 units for 6 consecutive months unlocks massive savings.",
                "quick_actions": [
                    "Cut just 0.6 units/day (e.g., trim iron use by 15 min or AC by 30 min) to drop safely to ~195 units.",
                    "Track your meter reading every Sunday so you never accidentally cross 200 units.",
                    "Replace remaining CFL or incandescent bulbs with 9W–12W LEDs."
                ],
            },
            "roman-ur": {
                "summary": "Zaroori alert: aap sirf 14 units se 200 wali limit cross kar gaye hain (total 214 units). Protected status tootnay se per-unit rate kaafi barh jata hai.",
                "why_high": "Yeh 14 extra units sirf rozana 30–45 minute extra AC ya iron chalane se barh gaye. 6 mahine lagatar ≤200 units rakhne se bill bohot kam ho jata hai.",
                "quick_actions": [
                    "Rozana sirf 0.6 unit kam karein (AC 30 min ya iron 15 min kam) taake mahine ke units ~195 rahein.",
                    "Har itwar (Sunday) meter reading check karein taake 200 cross na ho.",
                    "Purane bulbs hata kar 9W–12W LED bulbs lagayen."
                ],
            },
        },
    },
]


def get_demo_bill(demo_id: str | None = None) -> dict[str, Any]:
    if demo_id:
        for bill in DEMO_BILLS:
            if bill["id"] == demo_id:
                return bill
    return DEMO_BILLS[0]


def list_demo_bill_summaries() -> list[dict[str, str]]:
    return [
        {
            "id": bill["id"],
            "label": bill["label"],
            "provider": bill["provider"],
            "badge": bill["badge"],
            "units_consumed": str(bill["units_consumed"]),
            "payable_within_due_date": str(bill["payable_within_due_date"]),
        }
        for bill in DEMO_BILLS
    ]
