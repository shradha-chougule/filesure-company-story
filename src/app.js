// Rendering layer: builds the page from the clean model in data.js.
// All text from the JSON is escaped before it reaches the page, and
// long values wrap instead of breaking the layout.

import {
  cleanFilings, validateInput, fmtLakh, fmtDate, fyOf,
} from "./data.js";

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (x) => `${x >= 0 ? "+" : ""}${x.toFixed(1)}%`;

let model = null;
let metric = "revenue"; // or "profit"

function eventText(f) {
  switch (f.form) {
    case "Incorporation":
      return `Company incorporated with ${fmtLakh((f.capital_inr ?? 0) / 100000)} capital. First directors: ${(f.directors ?? []).join(" and ")}.`;
    case "Share allotment": {
      const price = f.shares ? Math.round(f.raised_inr / f.shares) : null;
      return `${Number(f.shares).toLocaleString("en-IN")} new shares allotted, raising ${fmtLakh(f.raised_inr / 100000)}${price ? ` (₹${price.toLocaleString("en-IN")} per share)` : ""}.`;
    }
    case "Loan registered":
      return `Loan of ${fmtLakh(f.amount_inr / 100000)} from ${f.lender} registered against the company.`;
    case "Loan repaid":
      return `Loan of ${fmtLakh(f.amount_inr / 100000)} to ${f.lender} shown as repaid — but see the date problem below.`;
    case "Director left":
      return `${f.name} left the board.`;
    case "Director joined":
      return `${f.name} joined the board.`;
    case "Annual return":
      return `Annual return filed: ${f.shareholders} shareholders.`;
    default:
      return `${f.form} filed.`;
  }
}

function hero(m) {
  const first = m.years[0], last = m.years[m.years.length - 1];
  const inc = m.filings.find((f) => f.form === "Incorporation");
  return `
  <p class="eyebrow">A company's story</p>
  <h1>${esc(m.company)}</h1>
  <p class="lede">Revenue grew from ${fmtLakh(first.revenueLakh)} in
  ${first.fy} to ${fmtLakh(last.revenueLakh)} in ${last.fy} — with a loss
  year and a missing year along the way.</p>
  <ul class="meta-row">
    ${inc ? `<li>Incorporated <b>${fmtDate(inc._date)}</b></li>` : ""}
    <li>Latest revenue <b>${fmtLakh(last.revenueLakh)}</b></li>
    <li>Latest profit <b>${fmtLakh(last.profitLakh)}</b></li>
  </ul>`;
}

function storyCards(m) {
  const first = m.years[0], last = m.years[m.years.length - 1];
  const losses = m.years.filter((y) => y.profitLakh < 0);
  const missing = m.allYears.filter((fy) => !m.byFy.has(fy));
  const margin = (last.profitLakh / last.revenueLakh) * 100;
  const cards = [
    ["growth", "The growth", `${fmtLakh(first.revenueLakh)} → ${fmtLakh(last.revenueLakh)}`,
     `About ${Math.round(last.revenueLakh / first.revenueLakh)}× the first year. That first year was partial, so early growth looks faster than it was.`,
     `<span class="mini-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`],
    ["hard", "The hard years", losses.length ? losses.map((y) => y.fy).join(" & ") : "None",
     losses.length
       ? `Losses of ${losses.map((y) => fmtLakh(Math.abs(y.profitLakh))).join(" and ")}.`
       : "No loss year in the accounts provided.",
     losses.length ? `<span class="story-badge bad">▼ loss years</span>` : ""],
    ["gap", "The gap", missing.length ? `No ${missing.join(", ")}` : "Complete",
     missing.length
       ? "No accounts for that year. We leave a gap — no guessing."
       : "Accounts for every year in the range.",
     missing.length ? `<span class="gap-visual" aria-hidden="true">?</span>` : ""],
    ["margin", "Where it stands", `${margin.toFixed(1)}% margin`,
     `${fmtLakh(last.profitLakh)} profit in ${last.fy}, its strongest year.`,
     `<span class="margin-track" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, margin)).toFixed(1)}%"></i></span>`],
  ];
  return `
  <section aria-labelledby="story-h">
    <h2 id="story-h">The story in 60 seconds</h2>
    <div class="story-grid">
      ${cards.map(([kind, tag, big, text, visual]) => `
        <article class="story-card ${kind}">
          <span class="tag">${esc(tag)}</span>
          <div class="big">${esc(big)}</div>
          <p>${esc(text)}</p>
          ${visual}
        </article>`).join("")}
    </div>
  </section>`;
}

function chart(m) {
  const rows = m.allYears.map((fy) => ({ fy, y: m.byFy.get(fy) ?? null }));
  const value = (y) => (metric === "revenue" ? y.revenueLakh : y.profitLakh);
  const vals = rows.filter((r) => r.y).map((r) => value(r.y));
  const max = Math.max(...vals, 0), min = Math.min(...vals, 0);
  // Small screens get a narrower viewBox and shorter labels, so every
  // bar fits the phone width with no sideways scrolling or cut-off years.
  const small = typeof window !== "undefined" && window.innerWidth < 640;
  // Loss bars hang below the axis: reserve extra room under them so the
  // loss value never touches the year labels (graph marks).
  const hasLoss = min < 0;
  const W = small ? 380 : 920;
  const H = hasLoss ? 380 : 340, padL = 8, padT = 30;
  const padB = hasLoss ? 72 : 34;
  const yearLabel = (fy) => (small ? fy.slice(2) : fy);
  const valLabel = (v) => {
    const text = fmtLakh(v).replace("₹", "");
    return small ? text.replace(" lakh", "L").replace(" crore", "Cr") : text;
  };
  const plotH = H - padB - padT;
  const zeroY = padT + (max / (max - min || 1)) * plotH;
  const slot = (W - padL * 2) / rows.length;
  const barW = Math.min(64, slot * 0.62);
  const yFor = (v) => zeroY - (v / (max - min || 1)) * plotH;

  const bars = rows.map((r, i) => {
    const cx = padL + slot * i + slot / 2;
    if (!r.y) {
      return `<g>
        <rect class="bar gap" style="animation-delay:${i * 90}ms" x="${cx - barW / 2}" y="${padT + 6}" width="${barW}" height="${zeroY - padT - 6}" rx="5"/>
        <text x="${cx}" y="${padT + 22}" text-anchor="middle">no</text>
        <text x="${cx}" y="${padT + 38}" text-anchor="middle">${small ? "data" : "accounts"}</text>
        <text x="${cx}" y="${H - 14}" text-anchor="middle">${yearLabel(r.fy)}</text></g>`;
    }
    const v = value(r.y);
    const top = Math.min(yFor(v), zeroY);
    const height = Math.max(2, Math.abs(yFor(v) - zeroY));
    const cls = v < 0 ? "bar loss" : r.y.flagged && metric === "revenue" ? "bar flagged" : "bar";
    const labelY = v < 0 ? zeroY + height + 20 : top - 8;
    return `<g>
      <title>${r.fy}: ${metric} ${fmtLakh(v)}${r.y.flagged ? " (unit corrected, see problems)" : ""}</title>
      <rect class="${cls}" style="animation-delay:${i * 90}ms" x="${cx - barW / 2}" y="${top}" width="${barW}" height="${height}" rx="5"/>
      <text class="val" style="animation-delay:${i * 90 + 350}ms" x="${cx}" y="${labelY}" text-anchor="middle">${esc(valLabel(v))}${r.y.flagged ? "†" : ""}</text>
      <text x="${cx}" y="${H - 14}" text-anchor="middle">${yearLabel(r.fy)}</text></g>`;
  }).join("");

  return `
  <section aria-labelledby="money-h">
    <h2 id="money-h">Revenue and profit</h2>
    <div class="card">
      <div class="controls" role="group" aria-label="Chart controls">
        <span class="seg">
          <button type="button" data-metric="revenue" aria-pressed="${metric === "revenue"}">Revenue</button>
          <button type="button" data-metric="profit" aria-pressed="${metric === "profit"}">Profit</button>
        </span>
      </div>
      <div class="chart-wrap">
        <svg class="chart" viewBox="0 0 ${W} ${H}" role="img"
             aria-label="Bar chart of ${metric} by financial year, with a gap for the missing year">
          <line class="axis" x1="${padL}" x2="${W - padL}" y1="${zeroY}" y2="${zeroY}"/>
          ${bars}
        </svg>
      </div>
      <p class="footnote">† Unit corrected — see problems below. The dashed
      bar is the missing year.</p>
      <details class="more">
        <summary>See exact figures</summary>
        ${table(m)}
      </details>
    </div>
  </section>`;
}

function table(m) {
  let prev = null, prevFy = null;
  const rows = m.allYears.map((fy) => {
    const y = m.byFy.get(fy);
    if (!y) {
      return `<tr class="gap-row"><td>${fy}</td><td colspan="5">No accounts in the data — gap left empty, not estimated</td></tr>`;
    }
    const gapYears = prevFy ? +fy.slice(0, 4) - +prevFy.slice(0, 4) : 1;
    const change = prev ? ((y.revenueLakh / prev.revenueLakh) - 1) * 100 : null;
    const margin = (y.profitLakh / y.revenueLakh) * 100;
    const row = `<tr>
      <td><b>${fy}</b>${y.flagged ? " †" : ""}</td>
      <td>${fmtLakh(y.revenueLakh)}<span class="as-filed">filed ${esc(y.asFiled)}</span></td>
      <td class="${y.profitLakh < 0 ? "neg" : ""}">${fmtLakh(y.profitLakh)}</td>
      <td class="${margin < 0 ? "neg" : "pos"}">${margin.toFixed(1)}%</td>
      <td>${change == null ? "—" : `${pct(change)}${gapYears > 1 ? `<span class="as-filed">over ${gapYears} years</span>` : ""}`}</td>
      <td>${fmtDate(y.filing._date)}<span class="as-filed">${esc(y.filing.id)}</span></td>
    </tr>`;
    prev = y; prevFy = fy;
    return row;
  }).join("");
  return `
  <div class="table-wrap">
    <table>
      <caption class="footnote" style="text-align:left">Exact figures behind the chart.</caption>
      <thead><tr>
        <th scope="col">Financial year</th><th scope="col">Revenue</th>
        <th scope="col">Profit</th><th scope="col">Margin</th>
        <th scope="col">Revenue change</th><th scope="col">Accounts filed</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
  <p class="footnote">† Filed as “lakhs”, read as crores — reasoning in
  the problems section.</p>`;
}

function timeline(m) {
  const eventsByFy = new Map();
  for (const f of m.filings) {
    if (f.form === "Accounts" || f._duplicate || f._superseded || !f._date) continue;
    const fy = f.financial_year ?? fyOf(f._date);
    if (!eventsByFy.has(fy)) eventsByFy.set(fy, []);
    eventsByFy.get(fy).push(f);
  }
  const headlines = {
    "2016-17": "A small start, and a first-year loss",
    "2017-18": "First profit",
    "2018-19": "Growth, and fresh money in",
    "2019-20": "Revenue slips, back into loss",
    "2020-21": "The missing year",
    "2021-22": "Recovery — with revised accounts",
    "2022-23": "Past ₹6 crore",
    "2023-24": "Steady growth, odd paperwork",
    "2024-25": "Biggest year yet",
  };
  const cards = m.allYears.map((fy) => {
    const y = m.byFy.get(fy);
    const events = eventsByFy.get(fy) ?? [];
    const money = y
      ? `Revenue ${fmtLakh(y.revenueLakh)} · ${y.profitLakh < 0 ? `loss ${fmtLakh(Math.abs(y.profitLakh))}` : `profit ${fmtLakh(y.profitLakh)}`}`
      : "No accounts this year, so revenue and profit are unknown — not zero.";
    return `
    <article class="year-card ${y ? "" : "missing"}" data-fy="${fy}">
      <div class="year-label">${fy}${y ? "" : "<small>no accounts</small>"}</div>
      <div class="year-body">
        <h3>${esc(headlines[fy] ?? "What happened")}</h3>
        <p class="money">${esc(money)}</p>
        ${events.length ? `<ul>${events.map((f) => `
          <li>${esc(eventText(f))}
          ${f._badges.map((b) => `<span class="chip warn">${esc(b)}</span>`).join("")}
          </li>`).join("")}</ul>` : ""}
      </div>
    </article>`;
  }).join("");
  return `
  <section aria-labelledby="years-h">
    <h2 id="years-h">Year by year</h2>
    <p class="section-sub">Slide sideways. The year in the middle is the
    one to read.</p>
    <div class="timeline year-slider" aria-label="Year by year, sliding cards">${cards}</div>
    <div class="slider-controls">
      <button class="btn secondary" type="button" id="year-prev">‹ Prev</button>
      <span class="slider-pos" id="year-pos" aria-live="polite"></span>
      <button class="btn secondary" type="button" id="year-next">Next ›</button>
    </div>
  </section>`;
}

function problems(m) {
  return `
  <section aria-labelledby="problems-h">
    <h2 id="problems-h">Problems in the data</h2>
    <p class="section-sub">${m.problems.length} problems found. Nothing was
    quietly fixed or dropped.</p>
    <div class="problem-grid">
      ${m.problems.map((p) => `
        <article class="problem ${p.level === "high" ? "high" : ""}">
          <h3>${esc(p.title)}</h3>
          <p class="handling"><b>How handled:</b> ${esc(p.handling)}</p>
          <details class="more">
            <summary>Evidence</summary>
            <p>${esc(p.evidence)}</p>
          </details>
        </article>`).join("")}
    </div>
  </section>`;
}

function rawList(m) {
  const rows = m.filings.map((f) => `
    <tr data-search="${esc(`${f.id} ${f.form} ${f.financial_year ?? ""} ${f.name ?? ""} ${f.lender ?? ""}`.toLowerCase())}">
      <td><b>${esc(f.id ?? "—")}</b></td>
      <td>${esc(f.form)}${f._badges.map((b) => `<span class="chip warn">${esc(b)}</span>`).join("")}</td>
      <td>${f._date ? fmtDate(f._date) : esc(f.filed)}</td>
      <td>${esc(f.financial_year ?? "—")}</td>
      <td>${esc(detail(f))}</td>
    </tr>`).join("");
  return `
  <section aria-labelledby="raw-h">
    <h2 id="raw-h">Check the source</h2>
    <p class="section-sub">All ${m.filings.length} filings, exactly as
    received. Duplicates and replaced filings are kept and labelled, so
    any number on this page can be traced back to its filing.</p>
    <details class="more raw-details">
    <summary>Open all ${m.filings.length} filings</summary>
    <input class="search" id="raw-search" type="search"
           placeholder="Search by ID, form or name…" aria-label="Search filings">
    <div class="card" style="padding-top:.4rem">
      <div class="table-wrap" style="margin-top:.6rem">
        <table class="raw">
          <thead><tr><th scope="col">ID</th><th scope="col">Form</th>
          <th scope="col">Filed</th><th scope="col">Year</th><th scope="col">Detail</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="footnote" id="raw-empty" hidden>No filing matches that search.</p>
    </div>
    ${checker()}
    </details>
  </section>`;
}

function detail(f) {
  if (f.form === "Accounts") return `Revenue ${f.revenue}, profit ${f.profit} (${f.unit})${f.note ? ` — ${f.note}` : ""}`;
  if (f.form === "Incorporation") return `Capital ${fmtLakh(f.capital_inr / 100000)}; directors ${(f.directors ?? []).join(", ")}`;
  if (f.form === "Annual return") return `${f.shareholders} shareholders`;
  if (f.form === "Share allotment") return `${Number(f.shares).toLocaleString("en-IN")} shares, ${fmtLakh(f.raised_inr / 100000)} raised`;
  if (/loan/i.test(f.form)) return `${f.lender}, ${fmtLakh(f.amount_inr / 100000)}`;
  if (/director/i.test(f.form)) return f.name ?? "";
  return "";
}

function checker() {
  return `
  <details class="checker">
    <summary>Check another filings file</summary>
    <div class="checker-body">
      <p class="section-sub" style="margin:0">Paste filings JSON in the same
      shape, or choose the file. Empty, wrong or very long input gets a
      clear message — the page above stays as it is until valid data arrives.</p>
      <textarea id="json-input" aria-label="Filings JSON"
        placeholder='{"company": "…", "filings": [ … ]}'></textarea>
      <div class="btn-row">
        <button class="btn" type="button" id="json-run">Build story from this JSON</button>
        <label class="btn secondary" for="json-file" style="cursor:pointer">Choose JSON file</label>
        <input id="json-file" type="file" accept=".json,application/json" hidden>
        <button class="btn secondary" type="button" id="json-reset">Back to Tarangini</button>
      </div>
      <p class="notice" id="json-notice" role="status"></p>
    </div>
  </details>`;
}

function render(m) {
  model = m;
  app.innerHTML = hero(m) + storyCards(m) + chart(m) + timeline(m) +
    problems(m) + rawList(m);
  wire();
}

function wire() {
  // Bars grow when the chart scrolls into view, not on page load —
  // otherwise the movement is over before anyone reaches the chart.
  const chartWrap = app.querySelector(".chart-wrap");
  if (chartWrap && "IntersectionObserver" in window) {
    chartWrap.classList.add("will-animate");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          chartWrap.classList.add("in-view");
          observer.disconnect();
        }
      }
    }, { threshold: 0.25 });
    observer.observe(chartWrap);
  }

  // Year slider: the card nearest the centre is the readable one —
  // full size and dark; side cards wait faded until they slide in.
  const slider = app.querySelector(".year-slider");
  if (slider) {
    const cards = [...slider.querySelectorAll(".year-card")];
    const pos = document.getElementById("year-pos");
    const prev = document.getElementById("year-prev");
    const next = document.getElementById("year-next");
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let active = 0;
    const updateActive = () => {
      const centre = slider.scrollLeft + slider.clientWidth / 2;
      let best = 0, bestDist = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - centre);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      active = best;
      cards.forEach((card, i) => card.classList.toggle("active", i === active));
      if (pos) pos.textContent = `${cards[active].dataset.fy} · ${active + 1} of ${cards.length}`;
      if (prev) prev.disabled = active === 0;
      if (next) next.disabled = active === cards.length - 1;
    };
    let ticking = false;
    slider.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => { updateActive(); ticking = false; });
      }
    }, { passive: true });
    const goTo = (i) => cards[Math.max(0, Math.min(cards.length - 1, i))]
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth",
                         inline: "center", block: "nearest" });
    prev?.addEventListener("click", () => goTo(active - 1));
    next?.addEventListener("click", () => goTo(active + 1));
    updateActive();
  }

  app.querySelectorAll("[data-metric]").forEach((btn) =>
    btn.addEventListener("click", () => { metric = btn.dataset.metric; render(model); }));

  const search = document.getElementById("raw-search");
  search?.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    let visible = 0;
    app.querySelectorAll(".raw tbody tr").forEach((row) => {
      const show = !q || row.dataset.search.includes(q);
      row.hidden = !show;
      if (show) visible++;
    });
    document.getElementById("raw-empty").hidden = visible > 0;
  });

  const notice = document.getElementById("json-notice");
  const showError = (msg) => { notice.className = "notice error"; notice.textContent = msg; };
  const apply = (raw) => {
    const { data, error } = validateInput(raw);
    if (error) return showError(error);
    try {
      render(cleanFilings(data));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      showError("That JSON is valid, but its filings are not in the expected shape, so no story could be built from it.");
    }
  };
  document.getElementById("json-run")?.addEventListener("click", () =>
    apply(document.getElementById("json-input").value));
  document.getElementById("json-file")?.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (file) apply(await file.text());
  });
  document.getElementById("json-reset")?.addEventListener("click", loadDefault);
}

async function loadDefault() {
  try {
    const res = await fetch("data/filings.json");
    if (!res.ok) throw new Error(res.status);
    render(cleanFilings(await res.json()));
  } catch {
    app.innerHTML = `<p class="notice error">The filings file could not be
      loaded. If you opened this page as a local file, serve the folder
      instead (for example <code>python3 -m http.server</code>) — browsers
      block local data files. On GitHub Pages it loads normally.</p>`;
  }
}

loadDefault();
