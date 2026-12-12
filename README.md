# ProjectBoard — Visual Multi-Project Overview Prototypes

Zero-build HTML/CSS/ES-module exploration prototypes for a **column-per-project** personal overview dashboard (non-Kanban), targeting a **27" widescreen monitor** and scaling fluidly down to phones on the go.

> **Start here for future development:** Read **[DESIGN.md](./DESIGN.md)** for the complete specification of all settled UI/UX design decisions and open backend/integration questions.

## Round 10 — Converged Prototype Z (`26-converged-v2.html`)

- **[Prototype Z — Converged v2 (`26-converged-v2.html`)](./26-converged-v2.html)**
  - **Unobtrusive Archive (`✓ Finished` / `✕ Cancelled`):** Quiet Archive button pinned to the bottom of the left Workspaces rail (and inside the Phone Workspaces sheet) + **Search ghost hits** whenever a query matches an archived project.
  - **Unified Reorderable Cards (No Special Under-Header Git Seam):**
    - **Commits Card:** Last 3 commits + `▾ +3 more commits` disclosure.
    - **Pull Requests Card:** All open PRs + `▾ Last 3 merged` disclosure.
    - **Issues Card:** Pinned issues + last 3 open issues + `▾ +N more open` disclosure when more than 3 open issues exist.
    - **AI Conversations Card (from W):** Clickable list of last `X` agent-pushed conversations expanding the pushed summary & session link.
    - **Bento Gallery Card (from X):** Asymmetric 4-tile photo mosaic (`+N` badge when `>4` photos) opening the multi-photo Lightbox carousel.
    - **Snippet Cards (`.md` / `.txt` / `.html`):** With inline **`+ Add todo…`** creation inside checklist cards and inside the phone `With Todos` tray.
  - **Desktop & Phone Baseline:** Sublime Text 4 Mariana (`urza/editor`) palette, Discord-style Workspaces, resizable wheel-scrollable Minimap with full-height Resize dropdown & icon-only Search, single-row resizable columns, direct-open right Shelf, and `<= 768px` 2-state Phone Overview (`Closed ↔ With Todos`) + `Focus Alone` + minimal bottom thumb bar.

## Earlier Rounds (Kept Open)
- Round 9 (Card & Archive Explorations): [W](./23-archive-vault-pocket.html) · [X](./24-archive-rail-handoff.html) · [Y](./25-archive-ledger-compact.html)
- Round 8 (Converged Clean Base): [V](./22-converged-clean.html)
- Round 7 (3-State Accordion & `vrtti` Explorations): [S](./19-accordion-3state-thumb.html) · [T](./20-vrtti-split-tab.html) · [U](./21-inbox-triage-focus.html)
- Round 6 (Phone UX Spectrum): [P](./16-mobile-snap-carousel.html) · [Q](./17-mobile-accordion-list.html) · [R](./18-mobile-discord-drawer.html)
