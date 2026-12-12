# ProjectBoard — Visual Multi-Project Overview Prototypes

Zero-build HTML/CSS/ES-module exploration prototypes for a **column-per-project** personal overview dashboard (non-Kanban), targeting a **27" widescreen monitor** and scaling fluidly down to phones on the go.

## Round 7 — 3-State Thumb-Zone Accordion, Solo Focus & `vrtti` (`urza/editor`) Visual Explorations

Refines the Vertical Accordion phone UX (`<= 768px`) while keeping the converged 27" desktop shell:
- **Bottom Thumb Controls Bar:** Workspaces, **icon-only 3-state fold button** (with 3 state pips), Quick Dump, Search, and Shelf all sit in easy thumb reach
- **3-State Accordion:** `0: Folded` (compact banner + 1-line status) ↔ `1: Todos` (banner + open `- [ ]` checkboxes only) ↔ `2: Full` (Git + all cards)
- **Single-Project Solo Focus (`⤢`):** Open any project alone on screen, and tap `← Back` to return to your exact overview position
- **3 Visual Ways to Connect Per-Project `vrtti` (`urza/editor`) Note Files:**
  - **[Prototype S — 3-State Accordion + Inline `vrtti` Buffer Card (`19-accordion-3state-thumb.html`)](./19-accordion-3state-thumb.html)**
  - **[Prototype T — Direct Thumb Workspaces + `Board ↔ vrtti File` Column Flip (`20-vrtti-split-tab.html`)](./20-vrtti-split-tab.html)**
  - **[Prototype U — Solo Stepper + `vrtti` Synced-Inbox Triage (`21-inbox-triage-focus.html`)](./21-inbox-triage-focus.html)**

## Earlier Rounds (Kept Open)
- Round 6 (Phone UX Spectrum): [P Snap Pager](./16-mobile-snap-carousel.html) · [Q Accordion v1](./17-mobile-accordion-list.html) · [R Discord Drawer](./18-mobile-discord-drawer.html)
- Round 5 (Workspaces & Git): [M Git Card](./13-git-card-workspaces.html) · [N Header Git Seam](./14-git-drawer-header.html) · [O Dirty Tree Git](./15-git-timeline-diff.html)
