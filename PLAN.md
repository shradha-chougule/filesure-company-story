# FileSure — A company's story

Deadline: Friday, 1 January 2027, 11:59 PM IST
Continue in: this side chat (Shradha's instruction, 30 Dec 2026)

## Task in one line
Turn one made-up company's raw filings (JSON) into a page a business owner
understands in one minute: year-by-year story, revenue and profit change,
hidden data problems found and explained, works on phone and laptop.

## Scoring (100)
- AI steering 35 — clear prompts, checking AI, changing direction when wrong
- System architecture 20
- Functionality 20
- Presentation 15
- Design 10 — as if going live on filesure.in for CAs, lawyers, owners

## Page structure planned
1. Company header: name, CIN/status if present, incorporation, one-line summary
2. "The story in 60 seconds" — 3-4 plain-English takeaways
3. Revenue & profit chart by year, with exact values on tap/hover and a table
   fallback (accessible, works without chart interaction)
4. Year-by-year timeline: filings/events grouped by financial year,
   plain-English labels with form names (AOC-4, MGT-7 etc.) kept for CAs
5. "Problems we found in the data" — each problem, evidence, how handled,
   and whether the number is shown, corrected, flagged, or excluded
6. Raw filings list (search/filter) so a CA can verify every claim
7. Empty / wrong / very long input states: no crash, clear message,
   long names and lists wrap or truncate safely

## Data rules (do not guess)
- Never invent a number. Every figure traces to a filing in the JSON.
- Audit first, design second: duplicates, missing years, nulls, negative or
  zero values, unit changes (rupees vs lakh vs crore), date formats and
  out-of-order dates, revised/amended filings, totals that do not add up,
  profit greater than revenue, director changes, late filings, name/CIN
  inconsistencies, very long strings.
- Show the handling decision next to the affected figure, not buried.

## Architecture planned
- Static site (HTML/CSS/JS), no build step, so GitHub Pages hosting is
  simple and the live link opens for anyone without sign-in.
- Separate layers: data cleaning -> story logic (year grouping, changes,
  problem detection) -> rendering. Cleaning decisions documented in README.
- JSON kept as a data file in the repo; page must not depend on a server.

## Submission checklist
- [ ] Live link, public, no sign-in (GitHub Pages / Vercel / Netlify)
- [ ] Public GitHub repo, all code pushed
- [ ] ai-chats/ folder with full unedited AI chats as Markdown (.md),
      exported, not rewritten by AI; check own messages show in full
- [ ] Video about 5 min (10 max): screen + camera, talk, do not read a
      script, do not ask AI to write a script; a few points on paper is fine
- [ ] Send everything from the "Send your work" tab by 1 Jan 11:59 PM IST
- Without AI chats and video, project is not reviewed.

## Waiting on
- The filings JSON file (download link in the brief did not come through
  in the pasted text). Shradha to download and upload it here.
