# ProjectBoard

Personal, non-Kanban **column-per-project** overview dashboard targeting a **27" widescreen monitor** and scaling fluidly down to phones on the go.

- **Design Spec:** Read **[DESIGN.md](./DESIGN.md)** for the settled UI/UX design, disk-first `_board/` data model, `vrtti` sync design, and rough backend REST API sketch.
- **Working UI Reference Prototype:** **[explorations/26-converged-v2.html](./explorations/26-converged-v2.html)** (or open the full hub at **[explorations/index.html](./explorations/index.html)**).

## Working Reference Prototype (`explorations/26-converged-v2.html`)

All UI exploration rounds (`01` through `26`, plus shared CSS/JS/assets) live under [`explorations/`](./explorations/). Prototype Z (`26-converged-v2.html`) is kept as the working visual and interaction reference for implementation:

- **Unobtrusive Archive (`Finished` / `Cancelled`):** Quiet Archive button pinned to the bottom of the left Workspaces rail (and inside the Phone Workspaces sheet) plus **Search ghost hits** whenever a query matches an archived project.
- **Unified Reorderable Cards (No Special Under-Header Git Seam):**
  - **Commits Card:** Last 3 commits + `+3 more commits` disclosure.
  - **Pull Requests Card:** All open PRs + `Last 3 merged` disclosure.
  - **Issues Card:** Pinned issues + last 3 open issues + `+N more open` disclosure when more than 3 open issues exist.
  - **AI Conversations Card:** Clickable list of last `X` agent-pushed conversations expanding the pushed summary and session link.
  - **Bento Gallery Card:** Asymmetric 4-tile photo mosaic (`+N` badge when `>4` photos) opening the multi-photo Lightbox carousel.
  - **Snippet Cards (`.md` / `.txt` / `.html`):** With inline **`+ Add todo...`** creation inside checklist cards and inside the phone `With Todos` tray.
- **Desktop & Phone Baseline:** Sublime Text 4 Mariana (`urza/editor`) palette, Discord-style Workspaces, resizable wheel-scrollable Minimap with full-height Resize dropdown and icon-only Search, single-row resizable columns, direct-open right Shelf, and `<= 768px` 2-state Phone Overview (`Closed` <-> `With Todos`) + `Focus Alone` + minimal bottom thumb bar.

## Earlier Explorations (Archived in `explorations/`)

- Hub: [explorations/index.html](./explorations/index.html)
- Round 9 (Card & Archive Explorations): [W](./explorations/23-archive-vault-pocket.html) · [X](./explorations/24-archive-rail-handoff.html) · [Y](./explorations/25-archive-ledger-compact.html)
- Round 8 (Converged Clean Base): [V](./explorations/22-converged-clean.html)
- Round 7 (3-State Accordion & `vrtti` Explorations): [S](./explorations/19-accordion-3state-thumb.html) · [T](./explorations/20-vrtti-split-tab.html) · [U](./explorations/21-inbox-triage-focus.html)
- Round 6 (Phone UX Spectrum): [P](./explorations/16-mobile-snap-carousel.html) · [Q](./explorations/17-mobile-accordion-list.html) · [R](./explorations/18-mobile-discord-drawer.html)
