# ProjectBoard — Visual Multi-Project Overview Prototypes

Zero-build HTML/CSS/ES-module exploration prototypes for a **column-per-project** personal overview dashboard (non-Kanban), targeting a **27" widescreen monitor** and scaling fluidly down to phones on the go.

## Round 8 — Converged Clean Board + Simplified 2-State Phone Overview

- **[Prototype V — Converged Clean (`22-converged-clean.html`)](./22-converged-clean.html)**
  - **27" Desktop (`> 768px`):** Sublime Text 4 Mariana (`urza/editor`) palette, Discord-style left Workspaces rail, resizable wheel-scrollable Minimap with full-row-height Resize preset dropdown (`Fit`, `Equal`, `Compact`, `Wide`) on the left and full-row-height icon-only expandable Search on the right, switchable Git views (under-header sparkbar seam + in-stack commit card), single-row resizable columns with picture headers & thin colored borders, and direct-open right Shelf.
  - **Phone (`<= 768px`):**
    - **2-State Global Overview:** Tapping a project banner strictly flips between **Closed** (compact picture banner + 1-line status) and **With Todos** (banner + `- [ ]` checkboxes).
    - **Focus Alone (`⤢`):** Opens a single project full-screen with `← Back` (and browser back support) to return to the overview.
    - **Minimal Bottom Thumb Row:** Workspace dropdown (`● ALL ▾`) on the left; binary Todos toggle icon, Search icon, and Shelf button on the right (`vrtti` and Quick Note dropped for now).

## Earlier Rounds (Kept Open)
- Round 7 (3-State Accordion & `vrtti` Explorations): [S 3-State + vrtti Card](./19-accordion-3state-thumb.html) · [T Thumb WS + vrtti Flip](./20-vrtti-split-tab.html) · [U Solo Pager + vrtti Inbox](./21-inbox-triage-focus.html)
- Round 6 (Phone UX Spectrum): [P Snap Pager](./16-mobile-snap-carousel.html) · [Q Accordion v1](./17-mobile-accordion-list.html) · [R Discord Drawer](./18-mobile-discord-drawer.html)
- Round 5 (Workspaces & Git): [M Git Card](./13-git-card-workspaces.html) · [N Header Git Seam](./14-git-drawer-header.html) · [O Dirty Tree Git](./15-git-timeline-diff.html)
