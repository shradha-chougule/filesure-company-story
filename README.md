# A company's story — FileSure take-home project

Turns one company's raw filings (`data/filings.json`) into a page a
business owner understands in a minute: the story in 60 seconds, revenue
and profit year by year, what happened each year, the problems hidden in
the data and how each was handled, and every filing as received.

The company (Tarangini Packaging Private Limited) and every figure are
made up, as the data file itself notes.

## Run it

Static site, no build step, no dependencies.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` as a local file will not load the JSON (browser
security); the page says so instead of failing silently. It deploys as-is
to GitHub Pages / Netlify / Vercel.

## How it is built

- `data/filings.json` — the raw filings, copied unchanged.
- `src/data.js` — the data layer. Parses both date formats, removes the
  duplicate filing, lets a revised filing supersede the original,
  converts rupees/lakhs/crores to one unit, detects the missing year,
  the impossible loan dates, late filing, missing annual returns and
  the 2023-24 unit that cannot be right. Every decision is returned in
  `problems` with its evidence, so the page shows its working.
- `src/app.js` — the rendering layer. Hero, 60-second story cards, SVG
  chart (revenue/profit toggle, bars grow when scrolled into view),
  exact-figures table, sliding year-by-year cards (readable card in the
  middle), problem cards, centre-aligned searchable filings table.
  All JSON text is escaped; long values wrap.
- `styles.css` — Paper & Ink palette chosen after design review,
  responsive layout, phone-first checks, focus states,
  reduced-motion support.
- `AUDIT.md` — the manual data audit done before building, with the
  normalised figures and reasoning.
- `tools/audit_json.py` — first-pass JSON audit script used to explore
  the file.
- `ai-chats/` — full, unedited AI conversation exports (Markdown), as
  required by the brief.

## Decisions worth knowing

- **2023-24 unit:** filed as "lakhs" 8.91, which would be a 98.6%
  revenue collapse followed by a jump to ₹11.25 crore. Read as crores
  it fits both neighbouring years. The chart uses the crore reading,
  marked †; the table shows the as-filed value too.
- **Missing 2020-21:** shown as a gap, never interpolated. Growth
  across it is labelled as a two-year change.
- **Loan dates:** repayment is dated before registration, so the page
  flags both and does not claim the loan's status either way.
- **No invented causes:** the filings say what happened, not why, so
  the story does not speculate.
- **Try your own data:** the "Check another filings file" section
  accepts pasted or uploaded JSON and handles empty, invalid and very
  large input with plain messages, leaving the current story intact.
