# ProjectBoard — Product & UI Design Specification

ProjectBoard is a personal, non-Kanban **column-per-project** overview dashboard designed to answer *"Where am I across all my projects, what happened recently, and what is next?"* at a single glance.

It targets a **27″ widescreen desktop monitor** (`2560×1440` / `1920×1080`) as its primary workspace while adapting fluidly down to **phones (`<= 768px`)** for checking status and todos on the go.

- **Canonical UI Reference Prototype:** [26-converged-v2.html](./26-converged-v2.html) + [v10-converged.js](./v10-converged.js)
  *(Earlier HTML files `01`–`25` in the repository are historical visual-exploration snapshots kept for archive reference only; `26-converged-v2.html` reflects the settled UI design documented below.)*

---

## 1. Core Design Principles

1. **Column per Project (Not Kanban):** Columns represent **projects**, not workflow stages (`Todo / Doing / Done`). A project can be a software repository, a hardware build, a business idea, or a physical home/workshop project.
2. **Project Is Just Project:** There are **no project-type badges or rigid categories** (`Code` vs `IRL` vs `Biz`). Any project simply composes whichever cards make sense for it (markdown notes, checklists, git commits, GitHub PRs/issues, AI agent sessions, photo galleries, HTML snippets).
3. **Everything Inside a Project Is a Card:** Below a project's picture header, all content—including Git commits, Pull Requests, Issues, AI Conversations, Photo Galleries, and freeform `.md`/`.txt`/`.html` snippets—lives in one unified, vertically stacked list of reorderable cards. Nothing gets special docked sub-headers or trapped scrollboxes.
4. **Natural Full-Page Vertical Scrolling:** Project columns sit side-by-side in a **single horizontal row** and grow downward naturally to fit their cards. The user scrolls the whole page vertically (never inside cramped fixed-height column scroll areas) and pans horizontally across columns via trackpad, scrollbar, or the Minimap.
5. **Three Distinct Project Lifecycle Visibility Tiers:**
   - **Open (On Board):** Active columns visible in the current Workspace.
   - **Shelved (`Shelf / Shelve / Open`):** Active or paused projects temporarily set aside into the narrow right-edge **Shelf** to clear visual focus, ready to bring back onto the board in one click.
   - **Archived (`Finished` or `Cancelled`):** Completed or abandoned projects moved out of active workspaces and the Shelf so they consume **zero** screen real estate, while remaining searchable and restorable.

---

## 2. Settled Visual Theme & Typography

ProjectBoard uses the **Sublime Text 4 Mariana + Default Dark** palette (shared with `urza/editor`):

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| App Backdrop | `--st-sidebar-bg` | `#22262A` | Page background, recessed checkboxes, code blocks |
| Chrome Surface | `--st-ui-bg` | `#2E3238` | Column outer container, drawers, popovers, buttons |
| Card Surface | `--st-background` | `#303841` | Individual cards inside columns (`Mariana blue3`) |
| Recessed Chrome | `--st-recessed` | `#1C2024` | Topbar, narrow Shelf rail, Minimap controls |
| Selected / Hover | `--st-selected` | `#393F46` | Active menu items, button hover |
| Primary Text | `--st-foreground` | `#D8DEE9` | Body copy, task items, commit/PR titles |
| Headings | `--st-heading` | `#E6EDF5` | Project titles, card headers, active labels |
| Muted Text | `--st-muted` | `#A6ACB9` | Secondary copy, summaries, inactive controls |
| Quiet Metadata | `--st-selection-border` | `#647382` | Timestamps, grips, disclosure links, counts |
| Primary Focus / Lens | `--st-caret` | `#F9AE58` | Minimap viewport lens, active borders, input focus (`Mariana orange`) |
| Per-Project Accents | `--accent` | `#99C794`, `#6699CC`, `#F9AE58`, `#5FB4B4`, `#C695C6`, `#F97B58`, `#EC5F67`, `#FAC761` | Thin column border tint, Minimap dot, checkbox fill |

- **Crisp Text Invariant:** Keep text-bearing card containers free of CSS `transform`, fractional scaling, and `backdrop-filter` blur so OS subpixel/grayscale font rasterization stays sharp.
- **Fonts:** System sans-serif (`Inter` / `Segoe UI` / `-apple-system`) for prose and titles; monospace (`JetBrains Mono` / `Consolas`) for metadata, git SHAs, counts, tags, and raw card editors.

---

## 3. Settled Desktop Layout (`> 768px`, 27″ Monitor Target)

The desktop viewport is organized into three horizontal zones:

```text
┌────────┬──────────────────────────────────────────────────────────┬─────────┐
│  Left  │  Sticky Minimap Row: [Resize ▾] [  Minimap + Lens  ] [🔍] │  Right  │
│  60px  ├──────────────────────────────────────────────────────────┤  54px   │
│  Work- │  Single Horizontal Row of Resizable Project Columns      │  Sticky │
│ spaces │  ┌──────────────┐ │ ┌──────────────┐ │ ┌──────────────┐  │  Shelf  │
│  Rail  │  │ Cover Header │ │ │ Cover Header │ │ │ Cover Header │  │ (Spines │
│        │  ├──────────────┤ │ ├──────────────┤ │ ├──────────────┤  │  open   │
│  ALL   │  │ Card         │ │ │ Card         │ │ │ Card         │  │ project │
│  DEV   │  │ Card         │ │ │ Card         │ │ │ Card         │  │   in 1  │
│  HOME  │  │ Card         │ │ │ Card         │ │ │ Card         │  │  click) │
│   ⊞    │  └──────────────┘ │ └──────────────┘ │ └──────────────┘  │         │
│   ＋   │                   ▲                                      │         │
│        │            14px Resize Gutter                            │         │
│  [🗄]  │  (Columns grow downward naturally; full-page Y scroll)   │         │
└────────┴──────────────────────────────────────────────────────────┴─────────┘
```

### 3.1 Left Workspaces Rail (`60px` Sticky Rail)
- Visually inspired by a compact Discord server rail; functionally acts like **virtual desktops**.
- **Many-to-Many Membership:** A single project can belong to multiple Workspaces (e.g., `ALL`, `DEV`, `HOME`). Underlying project cards and todos are shared, while **each Workspace independently remembers**:
  - Which projects belong to it
  - Column left-to-right order
  - Individual column pixel widths
  - Which projects in that Workspace are currently open vs. shelved
- **Controls:** Workspace squircle buttons with active left accent pill and active project count badge, `⊞` (manage workspace project membership / create project), `＋` (create workspace), and the quiet **Archive** button (`🗄` + archived count) pinned to the bottom of the rail.
- Dragging a project column onto a Workspace icon adds that project to that Workspace.

### 3.2 Sticky Minimap Row
- Sits sticky at the top of the center pane above the columns.
- **Minimap Track:** Renders proportional blocks for every open column in the active Workspace (tinted with each project's Mariana accent + dot + project name) overlaid by an orange **viewport lens** (`#F9AE58`) showing the currently visible horizontal slice.
  - **Wheel-to-Scroll:** Scrolling the mouse wheel anywhere over the Minimap row pans the project columns horizontally.
  - **Click / Drag Scrubbing:** Clicking or dragging across the Minimap scrubs horizontal scroll position smoothly (clicking a segment jumps to that column).
  - **Vertical Height Resizer:** A `6px` bottom drag handle resizes the Minimap row height (`26px`–`130px`; double-click resets to `42px`).
- **Left Control — Full-Height Resize Dropdown:** Matches exact Minimap track height (`var(--mm-track-h)`). Opens a compact menu of 4 quick width presets for the active Workspace:
  - **Fit to Screen** (divides available viewport width evenly across open columns, clamped to `>= 185px`)
  - **Equalize (`340px`)**
  - **Compact (`235px`)**
  - **Wide (`445px`)**
- **Right Control — Full-Height Icon-Only Expandable Search:** Matches exact Minimap track height. At rest it is a minimal `38px` magnifying-glass icon button (`🔍`) so the Minimap gets maximum width. Clicking it (or pressing `/`) expands it smoothly to `228px` to filter projects, highlight matching cards/Minimap segments, and collapse back to `38px` on `Escape` or empty blur.

### 3.3 Project Columns & Per-Column Resize Gutters
- **Outer Frame:** `border-radius: 10px` surface (`#2E3238`) with a thin Mariana colored border (`1px solid color-mix(in srgb, var(--accent) 48%, #38404A)`).
- **Picture Header (`122px`):** Full-bleed cover image fading smoothly via bottom gradient scrim into `#2E3238`.
  - **Bottom overlay:** Project title on left, relative last-updated badge (`4h ago`, `5d ago`) on right.
  - **Top-right hover/action pills:** `←` / `→` step reorder (in addition to header drag-and-drop), `Shelve →`, and a quiet `⋯` menu containing `✓ Archive as Finished` and `✕ Archive as Cancelled`.
- **Individual Column Resize Gutter (`14px`):** Placed after each column; dragging resizes that column (`185px`–`820px`) while updating the Minimap proportions live. Double-clicking a gutter resets that column to `340px`.

### 3.4 Right-Edge Sticky Shelf (`Shelf / Shelve / Open`)
- **Terminology:** The rail is the **Shelf**, putting a project there is **Shelve** (`Shelve →`), and bringing it back is **Open** (`← Open`).
- **Narrow Default (`54px`):** Displays vertical spine pills (cover thumbnail + top accent bar + vertical project title) for shelved projects in the current Workspace.
- **Direct-Open Interaction Rule:** Clicking a project spine in the narrow Shelf **immediately opens that project onto the board** (and scrolls it into view). **Only** the top `⇤ / ⇥` button widens (`288px`, showing shelf notes) or narrows (`54px`) the Shelf.
- Dragging any open project column onto the Shelf shelves it.

---

## 4. Settled Card Types (Unified Column Stack)

All cards share the `#303841` Mariana card surface, subtle `1px solid #3B444E` border, top `⠿` drag grip, and `↑` / `↓` reorder buttons. Freeform snippet cards can also be dragged across different projects; repo/API-bound cards reorder freely within their own project column.

1. **Freeform Snippet Cards (`.md`, `.txt`, `.html`):**
   - Double-clicking a card body (or clicking `✎`) opens an inline monospace textarea + format selector (`.md` / `.txt` / `.html`).
   - `+ .md`, `+ .txt`, `+ .html` dashed buttons sit at the bottom of every column to append new freeform cards.
2. **Todo Checklists & Inline `+ Add todo…` Creation:**
   - Any `.md` card containing `- [ ]` or `- [x]` task lines renders interactive checkboxes that toggle `[ ]` ↔ `[x]` directly in the card's source text.
   - Directly below the task list sits a quiet **`+ Add todo…`** input row (`Enter` or `Add` button appends a new `- [ ] <task>` line right below the last open task—above completed `[x]` items—and keeps focus in the input for rapid multi-todo entry).
   - Plain `.md` cards without tasks yet expose a `+☑` hover tool to start a checklist in one click.
3. **Commits Card (`⎇ branch` · `repo`):**
   - Regular card in the stack (no special docked header seam).
   - Shows the **last 3 commits** by default (`sha`, message, relative age) along a vertical commit node line.
   - If more commits exist, renders a quiet **`▾ +3 more commits`** toggle expanding up to 6 commits (`▴ Show 3 commits` to collapse).
4. **Pull Requests Card (`⑂ Pull Requests`):**
   - Shows **all open (and draft) PRs** by default (`#num` green/muted badge, title, `+additions −deletions`, CI pass checkmark).
   - Below open PRs, renders a quiet **`▾ Last 3 merged`** toggle (`✓ #num` purple badge, title, `merged X ago`) and `▴ Hide merged` when open.
5. **Issues Card (`⊙ Issues`):**
   - Shows **all pinned issues** at the top (`📌 #num` amber badge, title, label) followed by the **last 3 open (unpinned) issues** (`#num` teal badge, title, age).
   - **Conditional Disclosure:** Renders **`▾ +N more open`** *only* when more than 3 open unpinned issues exist (omitted when `<= 3`).
6. **AI Conversations Card (`✦ AI Conversations`):**
   - Displays an overview list of the last `X` agent-pushed conversations for the project (applicable to coding and non-coding projects alike).
   - Each row shows a status dot (`●` amber for running, `●` coral for awaiting user input, `●` slate/green for completed), conversation title, and source/age (`agy · 12m ago`).
   - Clicking any row unfolds the agent's pushed 2-line summary, agent/model + turn count (`Claude 4.6 · 14 turns`), and a session link (`↗ Open session`).
7. **Bento Photo Gallery Card (`Photos`):**
   - Designed for visual, hardware, and physical/IRL projects.
   - Displays an **asymmetric 4-tile Bento mosaic** (`1.35fr × 1fr`, `148px` tall: 1 tall feature image on the left, 1 wide tile top-right, and 2 tiles bottom-right with a `+N` remaining-photo count overlay when `>4` photos exist).
   - Clicking any tile opens the full-screen **Multi-Photo Lightbox Carousel** (`‹ / ›` navigation, `ArrowLeft` / `ArrowRight` / `Escape` keys, `k / N` counter, caption, and bottom thumbnail strip).

---

## 5. Settled Unobtrusive Archive (`Finished` & `Cancelled`)

- **Zero Active Real Estate:** Archived projects are excluded from active columns, Workspace count badges, Minimap segments, and Shelf spines.
- **Two Archive States:** `✓ Finished` (green badge) and `✕ Cancelled` (coral/red badge), each storing a close date (`Nov 2026`) and a 1-line outcome/reason summary.
- **Two Unobtrusive Entry Points:**
  1. **Bottom of Left Workspaces Rail (`🗄 N`):** Quiet icon pinned to the bottom of the 60px rail on desktop (and at the bottom of the `Workspaces` sheet on phone).
  2. **Sticky Search Ghost Hits:** Whenever a desktop or phone search query matches one or more archived projects, a compact dashed banner appears right beneath the search/minimap bar:
     `🗄 1 matching project in Archive (Home NAS & Offsite ZFS)  [View in Archive]`
- **Archive Modal Capabilities:** Filter by `All` / `✓ Finished` / `✕ Cancelled`, click `Peek` to read historical cards inline read-only, or click `↩ Restore` to move the project back onto the active Workspace board.

---

## 6. Settled Phone / Small-Screen UX (`<= 768px`)

While 27″ desktop is the primary workspace, phone is a first-class companion for checking global status, checking/adding todos, and focusing on one project on the go:

1. **2-State Global Overview (Strictly `Closed` ↔ `With Todos`):**
   - Vertical stack of compact (`~66px`) picture-backed project banners with thin colored accent borders, project title, subtle active-AI / open-PR pills, open-todo count pill, `⤢` Focus button, and 1-line status preview.
   - **Tapping a banner header strictly flips between `Closed` and `With Todos`.**
   - `With Todos` reveals only that project's open (and 2 most recent completed) checkboxes, an inline **`+ Add todo…`** input, and a quiet `Open project ⤢` link. Full multi-card stacks **never** expand inline inside the overview list.
2. **Focus Alone (`⤢`):**
   - Tapping `⤢` acts as the dedicated 3rd level—opening **that single project alone** full-screen with its cover header and complete unified card stack (notes, todos, commits, PRs, issues, gallery, AI conversations).
   - Supports `← Back` in the bottom thumb bar as well as native browser/OS back navigation (`history.pushState` / `popstate`), restoring the exact overview scroll position.
3. **Minimal Fixed Bottom Thumb Bar (`50px`):**
   - **In Overview (strictly 4 controls):**
     - Left: `[● ALL ▾]` Workspace selector (opens Workspaces bottom sheet, with `🗄 Archive` tucked at the bottom of that sheet).
     - Right: `[Todos Toggle Icon]` (binary expand/collapse `With Todos` across all visible projects), `[Search Icon]` (toggles sticky top search input + Archive ghost hits), and `[Shelf Icon + Count]` (opens Shelf bottom sheet to open shelved projects).
   - **In Focus Alone:** `[← Back]` on the left; `[⋯]` (Archive as Finished/Cancelled) and `[Shelve →]` on the right.

---

## 7. Open Design & Architecture Topics (For Next Phases)

The items below were intentionally left open during UI prototyping and should be resolved when designing the backend, storage layer, and real integrations:

1. **Persistence & File/Folder Storage Format:**
   - Decide how projects, cards, and workspaces live on disk/server: e.g., folder-per-project containing `.md` / `.txt` / `.html` files + `assets/` + JSON/TOML metadata vs. single file per project vs. SQLite-backed store.
   - Define cross-device state synchronization so workspaces, column widths, todos, and card edits stay synced between desktop and phone (including offline/spotty mobile connectivity).
2. **`vrtti` (`urza/editor`) Integration & Quick Note Capture:**
   - Future integration with per-project note files synchronized via `vrtti` (`urza/editor`), which is already used across all devices for quick idea dumps.
   - Revisit whether/how a "Quick Note / Quick Dump" flow should appear in ProjectBoard once the `vrtti` file/sync bridge is designed (explicitly dropped from the UI for now).
3. **Real-Device Phone Refinements:**
   - The 2-state overview + `Focus Alone` + minimal bottom bar is the settled baseline, but phone ergonomics remain open to refinement after real daily pocket use (e.g., uploading/snapping photos directly into a Bento gallery card from a phone, or swipe gestures).
4. **Git & GitHub Sync Architecture:**
   - Decide how `Commits`, `Pull Requests`, and `Issues` cards are populated and refreshed (local repo inspection vs. GitHub API / `gh` CLI / webhook push, auth token handling for private repos, caching/polling intervals, and click-through targets to GitHub URLs).
5. **AI Agent Conversations Push API:**
   - Define the lightweight HTTP/webhook payload for external coding and chat agents (`agy`, CLI agents, etc.) to push/upsert recent conversation entries (`id`, `projectId`, `title`, `status`, `summary`, `agent`, `turns`, `timestamp`, `sessionUrl`).
6. **In-App Project & Gallery Authoring Flows:**
   - UI flows for creating/editing project-level settings (renaming a project, choosing its Mariana accent color, uploading/changing cover images, binding a Git repo / GitHub `owner/repo`, editing archive outcome notes, and adding/reordering/removing Bento gallery images via drag-and-drop or clipboard paste).
