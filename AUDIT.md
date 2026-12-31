# Data audit — Tarangini Packaging Private Limited

Source: `data/filings.json` (19 records, copied unchanged).
Note in file: "This company and every figure are made up."

## Normalised accounts (all converted to ₹ lakh)

| Financial year | Filed as | Revenue | Profit | Margin | Filed |
|---|---|---:|---:|---:|---|
| 2016-17 | rupees 18,40,000 / -3,10,000 | 18.4 | -3.1 | -16.8% | 2017-10-28 |
| 2017-18 | lakhs 96.4 / 4.1 | 96.4 | 4.1 | 4.3% | 2018-10-30 |
| 2018-19 | lakhs 214.7 / 18.2 | 214.7 | 18.2 | 8.5% | 2019-10-29 |
| 2019-20 | lakhs 198.3 / -22.6 | 198.3 | -22.6 | -11.4% | 2021-01-12 |
| 2020-21 | — no accounts in data — | ? | ? | ? | — |
| 2021-22 | lakhs, revised 412.9 / 29.8 | 412.9 | 29.8 | 7.2% | 2022-12-15 |
| 2022-23 | crores 6.38 / 0.54 | 638.0 | 54.0 | 8.5% | 2023-10-29 |
| 2023-24 | "lakhs" 8.91 / 0.77 — see problem 5 | 891.0* | 77.0* | 8.6% | 2024-10-30 |
| 2024-25 | lakhs 1124.6 / 102.3 | 1124.6 | 102.3 | 9.1% | 2025-10-30 |

* Treated as crores, flagged on the page. See below.

Revenue change: +423.9%, +122.7%, -7.6%, (gap), +54.5%, +39.7%*, +26.2%.
2021-22 vs 2019-20 is +108.2% over two years, not one — do not annualise
without saying so. 2016-17 was a partial first year (incorporated
11 Jul 2016), so early growth rates flatter the company.

## Problems found, and handling

1. **Duplicate filing.** S1081 (2018-19 accounts) appears twice, identical
   figures, once with date `29/10/2019` and once `2019-10-29`.
   Handling: count once; parse both date formats; show duplicate in raw list.
2. **Revised accounts.** 2021-22 filed twice: S1166 (402.9 / 31.5,
   27 Oct 2022), then S1171 marked "Revised" (412.9 / 29.8, 15 Dec 2022).
   Handling: use revised figures everywhere; keep original visible as
   superseded, never add both. Revision raised revenue ₹10 lakh and
   lowered profit ₹1.7 lakh.
3. **Missing year.** No 2020-21 accounts at all.
   Handling: visible gap in chart and timeline, no interpolation,
   growth across the gap labelled as two-year change. Reason unknown —
   do not invent one.
4. **Units change between years.** Rupees (2016-17), lakhs, crores
   (2022-23), lakhs again. Handling: convert everything to ₹ lakh for
   comparison, always show the as-filed unit next to the figure.
5. **2023-24 unit looks wrong.** Filed as "lakhs" 8.91 / 0.77. Taken
   literally revenue falls 98.6% from ₹638 lakh, then jumps to
   ₹1,124.6 lakh next year. Read as crores (₹891 lakh / ₹77 lakh) it sits
   smoothly between 2022-23 and 2024-25, with a consistent ~8.6% margin.
   Handling: chart uses crore reading, marked with † and explained;
   table shows as-filed value too, so a CA can disagree.
6. **Loan repaid before it was registered.** Loan registered 20 Jan 2020
   (S1102, Sample Bank, ₹1.2 crore); "Loan repaid" same lender/amount
   dated 30 Jun 2019 (S1190) — about 7 months earlier, and placed out of
   order in the list. Handling: show both, flag chronology as impossible
   as filed; do not claim the loan is repaid or outstanding.
7. **List is not in date order.** Handling: sort by parsed filed date;
   keep original IDs so every row can be traced.
8. **Late accounts for 2019-20.** Filed 12 Jan 2021, while other years
   file in late October. Handling: flag as late relative to the company's
   own pattern; no fee/due-date claim, since AGM date is not in the data.
9. **Annual returns mostly missing.** Present for 2016-17, 2017-18 and
   2022-23 only (shareholders 2, 2, 5). Handling: shareholder change
   2 → 5 is shown as "by 2022-23", timing unknown; missing returns listed
   as a compliance gap in the data, not proof they were never filed.
10. **Events have no financial year.** Incorporation, share allotment
    (15,000 shares, ₹45 lakh raised = ₹300/share, 15 Feb 2019), loan,
    director change (Arvind Rao left, Farah Khan joined, both 2 Dec 2020).
    Handling: place by filed date; derive FY only for grouping, label it.
11. **Partial first year.** Incorporated 11 Jul 2016 with ₹1 lakh capital,
    directors Meera Joshi and Arvind Rao. 2016-17 revenue is not a full
    12 months. Handling: say so wherever early growth is quoted.

## Story the data supports
Small start and a first-year loss, fast growth to 2018-19, a loss year in
2019-20 (revenue -7.6%, profit -₹22.6 lakh), a missing 2020-21, then
recovery and steady growth to ₹11.25 crore revenue and ₹1.02 crore profit
in 2024-25, margin improving to 9.1%. Ownership widened from 2 to 5
shareholders by 2022-23; one director change in Dec 2020. No causes are
in the data, so the page states what happened, not why.
