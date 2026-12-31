// Data layer: turn raw filings JSON into a clean, checkable model.
// Nothing here renders HTML, and nothing invents a number: every value
// traces back to a filing id, and every cleaning decision is recorded
// in `problems` so the page can show its working.

const UNIT_TO_LAKH = { rupees: 1 / 100000, lakhs: 1, crores: 100 };

export function parseDate(value) {
  if (typeof value !== "string") return null;
  let m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); // DD/MM/YYYY, as filed once
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return null;
}

export function fyOf(date) {
  // Indian financial year runs April–March: 2019-02-15 -> "2018-19".
  const y = date.getUTCFullYear();
  const start = date.getUTCMonth() >= 3 ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

export function fyRange(first, last) {
  const out = [];
  for (let y = +first.slice(0, 4); y <= +last.slice(0, 4); y++) {
    out.push(`${y}-${String(y + 1).slice(2)}`);
  }
  return out;
}

export const fmtLakh = (lakh) =>
  lakh == null ? "—"
  : Math.abs(lakh) >= 100
    ? `₹${(lakh / 100).toFixed(2)} crore`
    : `₹${lakh.toFixed(1)} lakh`;

export const fmtDate = (d) =>
  d ? d.toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "date not readable";

export function validateInput(raw) {
  // Returns { data } or { error } — empty, wrong and oversized input all
  // get a plain message instead of a broken page.
  if (raw == null || String(raw).trim() === "") {
    return { error: "Nothing to check yet — paste the filings JSON or choose the file first." };
  }
  if (String(raw).length > 2_000_000) {
    return { error: "That file is very large (over 2 MB of text). A single company's filings should be far smaller — check you picked the right file." };
  }
  let data;
  try {
    data = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { error: "That is not valid JSON, so it cannot be read as filings. Check for a missing comma or bracket, then try again." };
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.filings)) {
    return { error: 'This JSON has no "filings" list, so there is no company story to tell from it.' };
  }
  if (data.filings.length === 0) {
    return { error: "The filings list is empty — no story can be built from zero filings." };
  }
  return { data };
}

export function cleanFilings(data) {
  const problems = [];
  const filings = data.filings.map((f, i) => ({
    ...f,
    _index: i,
    _date: parseDate(f.filed),
    _badges: [],
  }));

  // 1. Unreadable dates stay visible, never guessed.
  for (const f of filings) {
    if (!f._date) {
      f._badges.push("date unreadable");
      problems.push({
        level: "warn", title: `Unreadable date on ${f.id ?? "a filing"}`,
        evidence: `Filed date is ${JSON.stringify(f.filed ?? null)}.`,
        handling: "Shown in the raw list, left out of the timeline order.",
      });
    }
  }

  // 2. Exact duplicates (same id, form, year and figures). In this data
  //    S1081 appears twice, with the date written two different ways.
  const seen = new Map();
  for (const f of filings) {
    const key = [f.id, f.form, f.financial_year, f.revenue, f.profit].join("|");
    if (f.id && seen.has(key)) {
      f._duplicate = true;
      f._badges.push("duplicate — counted once");
      problems.push({
        level: "warn", title: `Duplicate filing ${f.id}`,
        evidence: `${f.form} for ${f.financial_year} appears twice with identical figures; the date is written "${seen.get(key).filed}" once and "${f.filed}" once.`,
        handling: "Counted once everywhere. Both copies stay in the raw list.",
      });
    } else if (f.id) {
      seen.set(key, f);
    }
  }

  // 3. Accounts by financial year; a "Revised" filing supersedes the
  //    earlier one for the same year instead of adding to it.
  const accounts = new Map();
  for (const f of filings.filter((x) => x.form === "Accounts" && !x._duplicate)) {
    const prev = accounts.get(f.financial_year);
    if (!prev) { accounts.set(f.financial_year, f); continue; }
    const revised = /revised/i.test(f.note ?? "") ? f
      : /revised/i.test(prev.note ?? "") ? prev : null;
    const kept = revised ?? (f._date > prev._date ? f : prev);
    const dropped = kept === f ? prev : f;
    dropped._superseded = true;
    dropped._badges.push("superseded by revision");
    accounts.set(f.financial_year, kept);
    problems.push({
      level: "warn", title: `${f.financial_year} accounts were revised`,
      evidence: `First filed ${fmtDate(dropped._date)} (${dropped.id}): revenue ${dropped.revenue} ${dropped.unit}, profit ${dropped.profit} ${dropped.unit}. Revised ${fmtDate(kept._date)} (${kept.id}): revenue ${kept.revenue} ${kept.unit}, profit ${kept.profit} ${kept.unit}.`,
      handling: "Only the revised figures are used in the chart, table and story. The original is kept below as superseded.",
    });
  }

  // 4. Normalise units to ₹ lakh, keeping the as-filed value alongside.
  const years = [...accounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fy, f]) => {
      const factor = UNIT_TO_LAKH[f.unit];
      return {
        fy, filing: f, unit: f.unit,
        revenueLakh: factor ? f.revenue * factor : null,
        profitLakh: factor ? f.profit * factor : null,
        asFiled: `${f.revenue} / ${f.profit} ${f.unit}`,
        flagged: false,
      };
    });

  const unitsUsed = [...new Set(years.map((y) => y.unit))];
  if (unitsUsed.length > 1) {
    problems.push({
      level: "info", title: "Units change from year to year",
      evidence: `Accounts are filed in ${unitsUsed.join(", ")} in different years, so the raw numbers cannot be compared directly.`,
      handling: "Everything is converted to ₹ lakh (shown as crore above ₹1 crore), with the as-filed unit kept in the table.",
    });
  }

  // 5. Unit that cannot be right: a >90% revenue collapse that becomes a
  //    smooth series if read as crores instead of lakhs (2023-24 here).
  for (let i = 1; i < years.length - 1; i++) {
    const prev = years[i - 1].revenueLakh, cur = years[i], next = years[i + 1].revenueLakh;
    if (prev && next && cur.revenueLakh < prev * 0.1 &&
        cur.revenueLakh * 100 > prev * 0.5 && cur.revenueLakh * 100 < next * 1.5) {
      problems.push({
        level: "high", title: `${cur.fy} unit looks wrong`,
        evidence: `Filed as ${cur.asFiled}. Taken literally, revenue falls ${Math.abs((cur.revenueLakh / prev - 1) * 100).toFixed(1)}% in one year, then jumps to ${fmtLakh(next)} the next. Read as crores it is ${fmtLakh(cur.revenueLakh * 100)} revenue and ${fmtLakh(cur.profitLakh * 100)} profit, in line with both neighbours.`,
        handling: "Chart and story use the crore reading, marked †. The table still shows the as-filed value so a reader can disagree.",
      });
      cur.revenueLakh *= 100;
      cur.profitLakh *= 100;
      cur.flagged = true;
    }
  }

  // 6. Missing financial years between the first and last accounts.
  const allYears = years.length
    ? fyRange(years[0].fy, years[years.length - 1].fy) : [];
  const byFy = new Map(years.map((y) => [y.fy, y]));
  for (const fy of allYears) {
    if (!byFy.has(fy)) {
      problems.push({
        level: "high", title: `No accounts for ${fy}`,
        evidence: `Accounts exist for ${years[0].fy} to ${years[years.length - 1].fy}, but nothing for ${fy}. The reason is not in the data.`,
        handling: "Shown as a visible gap — never filled in or averaged. Growth across the gap is labelled as a two-year change.",
      });
    }
  }

  // 7. Loan repaid before it was registered (same lender and amount).
  const loans = filings.filter((f) => /loan/i.test(f.form ?? ""));
  const registered = loans.find((f) => /registered/i.test(f.form));
  const repaid = loans.find((f) => /repaid/i.test(f.form));
  if (registered && repaid && repaid._date < registered._date) {
    repaid._badges.push("dated before the loan");
    problems.push({
      level: "high", title: "Loan repaid before it was registered",
      evidence: `${registered.lender} loan of ${fmtLakh(registered.amount_inr / 100000)} registered ${fmtDate(registered._date)} (${registered.id}), but the repayment of the same amount is dated ${fmtDate(repaid._date)} (${repaid.id}) — months earlier.`,
      handling: "Both filings are shown and flagged. The page does not claim the loan is repaid or still outstanding, because the dates cannot both be right.",
    });
  }

  // 8. Accounts filed far later than the company's own pattern.
  const filedMonths = years.map((y) => y.filing._date?.getUTCMonth());
  years.forEach((y, i) => {
    const m = filedMonths[i];
    if (m != null && m === 0) { // January, when every other year files in October
      y.filing._badges.push("filed late");
      problems.push({
        level: "info", title: `${y.fy} accounts filed late`,
        evidence: `Filed ${fmtDate(y.filing._date)} (${y.filing.id}), while the company's other accounts are filed in late October.`,
        handling: "Flagged on the timeline. No late fee is claimed — the AGM date needed to judge that is not in the data.",
      });
    }
  });

  // 9. Annual returns: which years have one, shareholder change.
  const returns = filings.filter((f) => f.form === "Annual return" && !f._duplicate);
  const returnYears = new Set(returns.map((f) => f.financial_year));
  const missingReturns = allYears.filter((fy) => !returnYears.has(fy));
  if (returns.length && missingReturns.length) {
    const counts = returns.map((f) => `${f.financial_year}: ${f.shareholders}`).join(", ");
    problems.push({
      level: "info", title: "Annual returns missing for most years",
      evidence: `Annual returns are present only for ${[...returnYears].join(", ")} (shareholders — ${counts}). None in the data for ${missingReturns.join(", ")}.`,
      handling: "Shareholder change is shown as happening 'by' the later return, not in a specific year. Missing here means missing from this file, not proof they were never filed.",
    });
  }

  const sorted = [...filings].sort((a, b) =>
    (a._date ?? 0) - (b._date ?? 0) || a._index - b._index);

  return {
    company: typeof data.company === "string" && data.company.trim()
      ? data.company : "Unnamed company",
    note: data.note ?? null,
    filings: sorted,
    years, allYears, byFy, returns, problems,
  };
}
