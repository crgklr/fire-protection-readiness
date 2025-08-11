## Fire Protection Readiness Self‑Assessment (Demo)

This repo contains a small, seller‑free self‑assessment tool you can drop into a blog or landing page. It’s meant to show manufacturers, distributors, and other B2B companies how a guided assessment can help customers evaluate their situation and immediately see how your products and services can improve their outcomes.

This example is framed as a fire protection readiness check for contractors and EHS leaders. At the end, users get a score/grade and specific improvement suggestions that align with offerings (sprinklers, foam systems, inspections, etc.). In your real deployment, you would swap questions, scoring, and product links to match your vertical and catalog.

### What’s included
- 5‑step wizard (static SPA, no backend)
  - Facility profile
  - Systems & age (sprinkler types, install/test years)
  - ITM (inspection/testing/maintenance)
  - Water supply & operations
  - Documentation & training
- Scoring model (0–100 with A–F grade)
  - Weights for testing currency, ITM, fit to hazards, water/ops, and docs/training
  - Sample logic includes common UL retest intervals and simple penalties
- Recommendations engine
  - Turns deductions into actionable suggestions with links to services/products
  - Example product callouts (3‑column) with “Buy”/“View product” CTAs
- Fire‑themed UI with iconized step chips and an animated progress bar

### Try it locally
```bash
cd /home/craigkeller/Code/self-assessment
python3 -m http.server 5173
# open http://localhost:5173
```

### Customize for your company
- Copy and steps: update headers and text in `app.js` render methods
- Scoring logic: edit `computeScore()` in `app.js` (weights, rules, deductions)
- Product & service links: update links assembled in `computeScore()` and the
  product callouts in the results section of `app.js`
- Styling: adjust CSS variables and components in `styles.css`

### Files
- `index.html`: page shell and mount point
- `app.js`: web component (`<fire-assessment-wizard>`) with UI and scoring
- `styles.css`: theme, layout, and component styles

### Notes on the example scoring
The demo implements a concise, weighted approach and includes simplified lab
test interval logic for different sprinkler types. It’s intentionally compact
to fit a blog demo and not meant to be exhaustive.

### Disclaimer
This tool is a demo that uses example content and simplified logic. It is not a
compliance determination and does not provide professional advice. In production,
you must configure the assessment, scoring, and product/service mapping to match
your company’s vertical, offering, and criteria. Always refer to applicable
standards (e.g., NFPA 13/25) and your Authority Having Jurisdiction (AHJ).


