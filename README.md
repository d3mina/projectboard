# ProjectBoard — Visual Multi-Project Overview Prototypes

Zero-build HTML/CSS/ES-module exploration prototypes for a **column-per-project** personal overview dashboard (non-Kanban), designed primarily for a **27" widescreen monitor** while adapting fluidly down to tablets and phones.

## Live Prototypes

- **[Exploration Hub (`index.html`)](./index.html)** — Side-by-side overview and UX matrix
- **[Prototype A — The Stage & Parked Shelf (`01-stage-and-shelf.html`)](./01-stage-and-shelf.html)**
  - `100dvh` two-altitude widescreen HUD: vibrant color-tinted active project pillars above, zero-guilt horizontal Parked Shelf dock below
  - Album-art cover color bleed, `+14d` staleness cooling simulator, parking breadcrumb prompt, inline LLM Git status draft, and mobile Swipe-Deck toggle
- **[Prototype B — Asymmetric Spotlight & Spine Cabinet (`02-spotlight-cabinet.html`)](./02-spotlight-cabinet.html)**
  - Full-height columns with `2×` Spotlight dossier for the primary focus project + `1×` pillars
  - Interactive Shape-Up Certainty Hill Curves (drag dot uphill/downhill), Status History Spark-Log, and collapsible right-edge vertical Book-Spine Cabinet for parked projects
- **[Prototype C — Studio Pinboard Lanes (`03-studio-pinboard.html`)](./03-studio-pinboard.html)**
  - Milanote-inspired tactile dot-grid studio wall with Dark Slate ↔ Warm Cork/Paper theme switch
  - Individually reorderable modular blocks inside each project lane (Polaroid photos, sticky status note, checklist, clickable color/material swatches, Git/LLM pulse, metrics), live 27" density slider, category spotlight lens, and pinned Parked Postcards rail

## Running Locally

Serve the directory with any static HTTP server (needed for ES module imports):

```bash
python3 -m http.server 8080
```
