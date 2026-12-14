# ProjectBoard — Product & UI Design Specification

ProjectBoard is a personal, non-Kanban **column-per-project** overview dashboard designed to answer *"Where am I across all my projects, what happened recently, and what is next?"* at a single glance.

It targets a **27″ widescreen desktop monitor** (`2560×1440` / `1920×1080`) as its primary workspace while adapting fluidly down to **phones (`<= 768px`)** for checking status and todos on the go.

- **Canonical UI Reference Prototype:** [prototype/index.html](./prototype/index.html)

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

## 2. Settled Visual Theme System & Typography

ProjectBoard uses semantic CSS custom properties in `prototype/css/theme.css` driven by `html[data-theme="..."]` (persisted per device in `localStorage` under `projectboard_prototype_theme`, with an inline pre-paint script in `index.html` to avoid flash on reload). All layout, card, and mobile stylesheets consume semantic tokens and `color-mix()` tints rather than hardcoded hex colors.

### 2.1 Core Semantic Tokens (Default: `Midnight`, sourced from `urza/yap`)

| Role | Token | `Midnight` Default | Usage |
| :--- | :--- | :--- | :--- |
| Outer Chrome | `--bg-chrome` | `#0D0D18` | Topbar, Workspaces rail, Minimap bar, Shelf, mobile thumb bar |
| Deep Chrome | `--bg-chrome-deep` | `#050510` | Minimap track, search well, rail count dots, Archive modal header |
| Board Canvas | `--bg-board` | `#0A0A14` | Open page backdrop behind columns (plus optional gradient or paper grain texture via `--board-bg-image`) |
| Column Tray | `--bg-column` | `#14141E` | Project column outer container |
| Card Surface | `--bg-card` | `#1A1A26` | Individual cards inside columns |
| Controls & Overlays | `--bg-control` | `#161620` | Buttons, popovers, dropdown menus, modals, mobile sheets |
| Hover / Selected | `--bg-hover` | `#242434` | Active menu items, hover fills |
| Recessed Wells | `--bg-recessed` | `#0E0E18` | Inputs, checkboxes, code blocks, AI rows inside cards |
| Paper Texture Layer | `--surface-texture`, `--surface-blend` | `none` / `multiply` | Seamless photographic paper grain `.webp` tiles blended onto matte paper themes |
| Primary Text | `--text` | `#D4D4E0` | Body copy, task items, commit/PR titles |
| Headings | `--text-strong` | `#FFFFFF` | Project titles, card headers, active labels |
| Muted Text | `--text-muted` | `#A0A0B0` | Secondary copy, summaries, inactive controls |
| Quiet Metadata | `--text-subtle` | `#7A7A90` | Timestamps, grips, disclosure links, counts |
| Borders | `--border-subtle`, `--border`, `--border-strong` | `rgba(...)`, `#232334`, `#383850` | Card seams, column frames, popover/modal borders |
| Primary Focus / Lens | `--focus` | `#B388FF` | Minimap viewport lens, active borders, input focus |
| Status & Project Accents | `--c-green`, `--c-blue`, `--c-teal`, `--c-purple`, `--c-orange`, `--c-coral`, `--c-red`, `--c-yellow`, `--accent` | Theme-tuned semantic set | PR/issue pills, diff stats, AI dots, column border tint, Minimap dots, checkbox fills |
| Photo & Cover Scrims | `--cover-scrim`, `--ov-scrim`, `--cover-title`, `--cover-btn-*`, `--ov-*` | Theme-tuned per dark/light | Keeps cover titles and mobile overview cards legible on both dark and paper themes |

### 2.2 Built-In Themes & Switcher

All palettes are sourced verbatim from established themes rather than hand-invented colors. Textured paper themes avoid `#FFFFFF` completely and multiply seamless photographic paper grain tiles (`prototype/assets/textures/paper-{cotton,washi,stone}.webp`) across chrome, board, columns, and cards for low-glare matte reading.

- **Theme Switcher:** Grouped dropdown (`Dark Themes` and `Textured Paper`) in the desktop topbar and inside the phone `Workspaces -> Theme` bottom sheet (keeping the 4-control bottom thumb bar intact). Changes sync immediately across tabs and with the desktop Phone Preview iframe.
- **Dark Themes (10):**
  1. **`midnight` (Midnight, default):** Verbatim `urza/yap` Midnight (`#0A0A14` / `#14141E` / `#1A1A26`, `#B388FF` violet focus).
  2. **`tokyo-night` (Tokyo Night):** Official Enkia / folke palette (`#1A1B26` / `#1F2335` / `#24283B`, `#7AA2F7` blue focus).
  3. **`catppuccin-mocha` (Catppuccin Mocha):** Official Catppuccin Mocha (`#181825` / `#1E1E2E` / `#313244`, `#CBA6F7` mauve focus).
  4. **`rose-pine` (Rosé Pine):** Official Rosé Pine Main (`#191724` / `#1F1D2E` / `#26233A`, `#EBBCBA` rose focus).
  5. **`kanagawa` (Kanagawa Wave):** Official `rebelot/kanagawa.nvim` (`#1F1F28` / `#2A2A37` / `#363646`, `#DCA561` autumn yellow focus).
  6. **`nord` (Nord):** Verbatim `urza/yap` & Arctic Ice Studio Nord (`#2E3440` / `#242933` / `#3B4252`, `#88C0D0` frost focus).
  7. **`gruvbox-dark` (Gruvbox Dark):** Official `morhetz/gruvbox` (`#282828` / `#32302F` / `#3C3836`, `#FABD2F` yellow focus).
  8. **`ocean` (Ocean):** Verbatim `urza/yap` teal-to-navy gradient + `#26D0CE` cyan focus.
  9. **`aurora` (Aurora):** Verbatim `urza/yap` indigo-to-navy gradient + `#A78BFA` violet focus.
  10. **`mariana` (Mariana / vrtti):** Sublime Text 4 Mariana `#303841` blue-slate with quiet low-contrast borders and `#F9AE58` focus.
- **Textured Paper Themes (4, matte low-glare, zero `#FFFFFF`):**
  11. **`flexoki-paper` (Flexoki Paper):** Steph Ango's official Flexoki palette (`#DAD8CE` / `#E6E4D9` / `#F2F0E5`) + matte cotton grain (`paper-cotton.webp`).
  12. **`kanagawa-washi` (Kanagawa Washi):** Official Kanagawa Lotus palette (`#D5CEA3` / `#DCD5AC` / `#E5DDB0`) + handmade mulberry fiber (`paper-washi.webp`).
  13. **`solarized-paper` (Solarized Paper):** Verbatim Ethan Schoonover / `urza/yap` Solarized Light (`#DDD6C1` / `#E3DCC8` / `#EEE8D5`) + matte cotton grain (`paper-cotton.webp`).
  14. **`stone-paper` (Catppuccin Stone):** Official Catppuccin Latte muted stone tones (`#CCD0DA` / `#DCE0E8` / `#E6E9EF`) + archival linen drafting paper (`paper-stone.webp`).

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
  - Which projects belong to it (shared in `workspaces.json`)
  - Column left-to-right order (shared in `workspaces.json`)
  - Which projects in that Workspace are currently open vs. shelved (shared in `workspaces.json`)
  - Individual column pixel widths (stored locally per device in `localStorage`, so a 14″ laptop and a 27″ monitor keep their own widths)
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
- **Outer Frame:** `border-radius: 10px` surface (`var(--bg-column)`) with a thin accent-tinted border (`1px solid color-mix(in srgb, var(--accent) var(--col-accent-mix), var(--border))`).
- **Picture Header (`122px`):** Full-bleed cover image with theme-aware gradient scrim (`var(--cover-scrim)`).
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

All cards share the `var(--bg-card)` surface, subtle `1px solid var(--border)` border, top `⠿` drag grip, and `↑` / `↓` reorder buttons. Freeform snippet cards can also be dragged across different projects; repo/API-bound cards reorder freely within their own project column.

1. **Freeform Snippet Cards (`.md`, `.txt`, `.html`):**
   - Backed by real `.md`, `.txt`, or `.html` files on disk and synced with `vrtti` (`urza/editor`) for editing across devices (see §7.4). *(The UI prototype includes an inline `<textarea>` fallback; whether the production web UI delegates prose editing strictly to `vrtti` is tracked in §9.1.)*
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
     - Left: `[● ALL ▾]` Workspace selector (opens Workspaces bottom sheet, with `Theme` and `🗄 Archive` tucked at the bottom of that sheet).
     - Right: `[Todos Toggle Icon]` (binary expand/collapse `With Todos` across all visible projects), `[Search Icon]` (toggles sticky top search input + Archive ghost hits), and `[Shelf Icon + Count]` (opens Shelf bottom sheet to open shelved projects).
   - **In Focus Alone:** `[← Back]` on the left; `[⋯]` (Archive as Finished/Cancelled) and `[Shelve →]` on the right.

---

## 7. Settled Data Model, Sync & `vrtti` Integration

For human browsing, ProjectBoard's web UI acts primarily as a **calm overview dashboard** to see project status at a glance (while `vrtti` (`urza/editor`) handles rich cross-device text editing and direct file editing on disk is always supported). Underneath, the ProjectBoard REST API (see §8) serves as a full read/write interface over `_board/` so AI agents and UI actions can create and edit projects, cards, and todos directly.

### 7.1 Deployment & Central `_board/` Directory

- **Workstation Container Behind Caddy:** ProjectBoard runs as a self-hosted Docker container on the main workstation behind Caddy (HTTPS), reachable from the workstation, VMs, a travel laptop, and a phone.
- **Decoupled from Project Locations:** The container mounts **only** one data directory (`_board/`). Actual project work can live on the workstation (`D/PROJECTS`), inside separate VMs, on a laptop, on GitHub, or in the physical world without mounting source directories into the container.
- **Fast Mobile Caching:** The browser PWA caches the board snapshot in `IndexedDB` so the overview renders right away on slow or spotty mobile networks and refreshes from the server in the background.

### 7.2 On-Disk Folder & File Layout

```text
_board/
├── workspaces.json              # Semantic workspace lists & shelved projects (no pixel widths)
├── .vrtti-device.json           # ProjectBoard's vrtti device keypair & sync cursor for "board"
├── projects/                    # Active and shelved projects
│   └── <slug>/
│       ├── project.json         # Title, accent, cover, shelfNote, github, cards[] (with vrttiId)
│       ├── cover.webp           # Optional cover image
│       ├── next-up.md           # Synced with vrtti "board" space ("<slug> / next-up.md")
│       ├── notes.md             # Plain .md, .txt, or .html card files
│       ├── photos/              # Optional Bento gallery images
│       │   ├── 01-framing.jpg
│       │   └── 02-wiring.jpg
│       └── .feeds/
│           ├── github.json      # Commits, PRs, Issues pulled from GitHub GraphQL
│           └── ai.json          # Last ~20 agent sessions pushed via POST /api/projects/<slug>/ai
└── archive/                     # Finished and Cancelled projects
    └── <old-slug>/
        ├── project.json         # Includes archive: { state, closedAt, summary }
        ├── *.md                 # Plain files kept on disk; deleted from vrtti "board" space
        └── .feeds/              # Frozen final GitHub & AI snapshot for read-only Archive Peek
```

- **Drop-In Files & Photos:** Any `.md`, `.txt`, or `.html` file placed in `projects/<slug>/` that is not listed in `project.json` `cards` appears automatically at the bottom of the column. A `gallery` card reads all image files in its `dir` (`photos/`) sorted by filename without requiring manual JSON edits.
- **Dragging Freeform Cards Across Projects:** Moving a snippet card from project `a` to project `b` moves the file from `projects/a/` to `projects/b/`, updates both `project.json` `cards` arrays, and renames the synced note title prefix in `vrtti` to `b / <file>`.

### 7.3 JSON File Shapes

#### `_board/workspaces.json` (Shared Semantic State)
```json
{
  "workspaces": [
    {
      "id": "all",
      "short": "ALL",
      "name": "Main Overview",
      "accent": "#F9AE58",
      "autoIncludeNew": true,
      "projects": ["vrtti", "yap", "attic", "phonekeeb", "skymusic"],
      "shelved": ["skymusic"]
    },
    {
      "id": "dev",
      "short": "DEV",
      "name": "Software",
      "accent": "#99C794",
      "projects": ["vrtti", "yap", "phonekeeb"],
      "shelved": []
    }
  ]
}
```
- **`autoIncludeNew: true`:** Any new folder created under `_board/projects/<slug>/` automatically joins the `ALL` workspace without touching focused workspaces like `DEV` or `IRL`.
- **Per-Device Screen State (`localStorage` only):** Active theme (`projectboard_prototype_theme`), column pixel `widths` per workspace, `activeWorkspaceId`, Minimap bar height, Shelf narrow/wide toggle (`54px` vs `288px`), and temporary card disclosure toggles stay local to each browser so a 27″ monitor, 14″ laptop, and phone never overwrite each other's view geometry.

#### `_board/projects/<slug>/project.json`
```json
{
  "title": "vrtti",
  "accent": "#F9AE58",
  "cover": "cover.webp",
  "shelfNote": "Wayland CSD polish next",
  "github": "urza/editor",
  "archive": null,
  "cards": [
    { "type": "file", "file": "next-up.md", "vrttiId": "7f3a91c0-..." },
    { "type": "commits" },
    { "type": "prs" },
    { "type": "issues" },
    { "type": "ai", "limit": 4 },
    { "type": "file", "file": "wayland-notes.md", "vrttiId": "9c1204ab-..." },
    { "type": "gallery", "dir": "photos" }
  ]
}
```
When archived (`Finished` or `Cancelled`), `archive` stores:
```json
{
  "state": "finished",
  "closedAt": "2026-11-18",
  "summary": "4x8TB RAIDZ1 pool live with nightly replication."
}
```

### 7.4 `vrtti` (`urza/editor`) Integration (`board` Space)

```text
  Workstation, VM, Laptop, Phone
 ┌──────────────────────────────┐
 │            vrtti             │  <-- Edit text cards (.md, .txt, .html)
 │       (Space: "board")       │      Note titles: "<slug> / <filename>"
 └──────────────┬───────────────┘
                │ age-encrypted sync
                ▼
 ┌──────────────────────────────┐
 │         vrtti-server         │
 └──────────────┬───────────────┘
                │ ProjectBoard is an invited member device in "board"
                ▼
 ┌──────────────────────────────┐
 │     ProjectBoard Server      │  <-- Mirrors text files into _board/projects/<slug>/
 └──────────────────────────────┘
```

- **One Dedicated `board` Space:** ProjectBoard holds its own `vrtti` device keypair (`.vrtti-device.json`) and is invited to **only** one dedicated `board` space in `vrtti`. It never receives keys, notes, or titles from `personal` or other spaces. Using a single `board` space keeps `vrtti`'s `Settings › Devices` grid clean, and phones/laptops can set `board` to `Titles only` so closed cards rest quietly in the `board` drawer.
- **File Mapping:** Each active text card file in `_board/projects/<slug>/<file>` maps via `vrttiId` in `project.json` to a synced document in the `board` space titled `<slug> / <file>`. Edits in `vrtti` on any device pull down to disk and update ProjectBoard; cards in ProjectBoard can link straight to `vrtti` (`#note=<vrttiId>`). Non-text data (photos, covers, workspaces, GitHub cache, AI sessions) never enters `vrtti`.

### 7.5 Archive Lifecycle on Disk & in `vrtti`

- **On Archive (`Finished` or `Cancelled`):** ProjectBoard records the `archive` object in `project.json`, moves `_board/projects/<slug>/` to `_board/archive/<slug>/` (keeping all `.md`/`.txt`/`.html` files, photos, and final `.feeds/` snapshots intact on disk for read-only Archive `Peek`), and deletes the project's synced notes from the `vrtti` `board` space so old projects do not accumulate in `vrtti`.
- **On Restore (`↩ Restore`):** ProjectBoard moves `_board/archive/<slug>/` back to `_board/projects/<slug>/`, clears `archive`, and re-creates the project's text cards in the `vrtti` `board` space.

### 7.6 External Feeds (Unified GitHub Pull & AI Push)

1. **Unified GitHub Pull (`.feeds/github.json`):**
   - All Git information (latest 6 default-branch commits, open/draft PRs + last 3 merged PRs with diff stats and CI status, and pinned + open issues) is pulled directly from the GitHub GraphQL API by the ProjectBoard server using `"github": "owner/repo"` and a single `GITHUB_TOKEN`.
   - No local git hooks or per-machine commit push scripts are needed on workstations, VMs, or laptops, and every commit, PR, and issue links directly to its GitHub URL.
2. **AI Agent Conversations Push (`POST /api/projects/<slug>/ai` -> `.feeds/ai.json`):**
   - Single bearer-authenticated HTTP endpoint where external coding or chat agents (`agy`, CLI agents, scripts) on any machine upsert session entries by `id` (`id`, `title`, `status`, `summary`, `agent`, `source`, `turns`, `updatedAt`, `sessionUrl`), keeping the latest ~20 entries on disk per project.

---

## 8. Backend & Agent-Friendly REST API (Rough Design Sketch)

> **Status — Rough Design, Not a Final Plan:** The points below capture our initial backend and REST API direction from brainstorming. They intentionally keep things minimal and flexible rather than locking in final route signatures, payload schemas, or an implementation plan.

### 8.1 Stack, Storage & Auth Principles

1. **ASP.NET Core Minimal API Behind Reverse Proxy:**
   - Simple REST API built with ASP.NET Core Minimal API (`.NET 10`), running inside a Docker container behind a reverse proxy (Caddy HTTPS).
2. **No Database — Filesystem Is the Source of Truth:**
   - **Zero SQLite / Postgres:** Everything lives directly as plain JSON, Markdown/text, and image files inside `_board/`.
   - **Direct Disk Reads (No Sticky `inotify` Cache):** Requests read directly from `_board/` on disk rather than relying on `FileSystemWatcher` cache invalidation (which can miss host-side edits across Docker bind mounts). Editing `.md` / `.json` files on disk, dropping images into `photos/`, or adding project folders is reflected immediately on the next read.
   - **Atomic Writes:** Mutations take a simple in-process lock (`SemaphoreSlim`), read the latest file state from disk before modifying, and write via temp-file + atomic overwrite move (`*.tmp` -> target) so concurrent agent/UI writes and manual disk edits do not corrupt files.
3. **No Users — Single Simple Token (`sbx`-Friendly):**
   - **Single `PROJECTBOARD_TOKEN` env var:** No user accounts, no roles, and no token database.
   - **Agents & `sbx` (Docker Sandboxes):** Agents pass `Authorization: Bearer <token>` over standard HTTPS through the reverse proxy. Stateless, no cookies or CSRF dance, and compatible with `sbx` domain allowlisting (`sbx policy allow network <host>`) as well as `sbx` proxy secret/header injection.
   - **Browser UI (`<img>`-Friendly Cookie Bridge):** Pasting the same token once into the UI (`POST /api/auth/login`) sets an `HttpOnly; Secure; SameSite=Lax` cookie. Middleware accepts **either** `Authorization: Bearer` **or** that cookie so native `<img src="...">` tags for covers and Bento gallery photos load without JS blob workarounds.
4. **First-Class Agent Ergonomics:**
   - Designed so an agent can not only push session summaries, but also check status, create/edit/shelve/archive projects, manage workspaces, write `.md`/`.txt`/`.html` cards, and add/toggle todos whenever asked.
   - **Human-readable keys:** URLs use project `slug` (`yap`, `vrtti`, `attic`), workspace `id` (`all`, `dev`), and `filename` (`next-up.md`) rather than opaque UUIDs.
   - **Safe partial `PATCH`:** Metadata updates use `PATCH` so an agent changing `shelfNote` or `github` never risks wiping `cards[]`.
   - **One-read self-discovery:** `GET /api/llms.txt` (alongside `/openapi/v1.json`) returns a short, server-generated Markdown cheat sheet of routes, example payloads, and current workspace/project slugs.

### 8.2 Rough REST Endpoint Sketch

- **Overview, Auth & Discovery**
  - `GET /api/board` — Full active snapshot (`workspaces`, open/shelved `projects` with cards & feeds, plus lightweight `archived` summaries for search ghost hits). Powers zero-RTT PWA hydration.
  - `GET /api/llms.txt` *(+ `/openapi/v1.json`)* — Compact Markdown API & slug guide for agents.
  - `POST /api/auth/login` — Validates `PROJECTBOARD_TOKEN` and sets the browser `HttpOnly` cookie.
- **Workspaces**
  - `GET /api/workspaces` — List workspaces.
  - `POST /api/workspaces` — Create workspace (`id`, `short`, `name`, `accent`, `autoIncludeNew`).
  - `PATCH /api/workspaces/{id}` — Partial update (`name`, `accent`, `projects[]` order, `shelved[]`), plus optional convenience `POST /api/workspaces/{id}/shelve/{slug}` and `.../open/{slug}`.
  - `DELETE /api/workspaces/{id}` — Delete workspace (leaves projects intact).
- **Projects & Archive Lifecycle**
  - `GET /api/projects` — Compact project index (`slug`, `title`, `workspaces`, `shelfNote`, open-todo count, last activity; `?includeArchived=true`) for cheap agent status checks.
  - `GET /api/projects/{slug}` — Full single project (metadata, card contents, GitHub & AI feeds, photo URLs; works for archived `Peek` too).
  - `POST /api/projects` — Create project (`slug`, `title`, `accent`, optional `github`, target `workspaces[]`, and optional initial text card files in one call; auto-joins `autoIncludeNew` workspaces).
  - `PATCH /api/projects/{slug}` — Partial update (`title`, `accent`, `shelfNote`, `github`, `cards[]` order, or slug rename).
  - `POST /api/projects/{slug}/archive` — `{ state: "finished" | "cancelled", summary }` (moves folder to `_board/archive/` and cleans up `vrtti` notes).
  - `POST /api/projects/{slug}/restore` — Restores folder back to `_board/projects/` and re-syncs notes to `vrtti`.
- **Text Card Files & Quick Todos**
  - `GET /api/projects/{slug}/files/{filename}` — Read `.md` / `.txt` / `.html` card content.
  - `PUT /api/projects/{slug}/files/{filename}` — Create or overwrite a text card (registers in `cards[]` if new; queues `vrtti` sync when enabled).
  - `DELETE /api/projects/{slug}/files/{filename}` — Delete card file.
  - `POST /api/projects/{slug}/files/{filename}/move` — `{ targetProject }` (move freeform card across projects).
  - `POST /api/projects/{slug}/todos` & `PATCH /api/projects/{slug}/todos` — Append `- [ ]` todos or toggle `[ ]` ↔ `[x]` without rewriting entire Markdown files by hand.
- **Media & External Feeds**
  - `PUT /api/projects/{slug}/cover` — Upload cover image.
  - `POST /api/projects/{slug}/photos` & `DELETE /api/projects/{slug}/photos/{filename}` — Upload/remove Bento gallery images (served via `GET /api/projects/{slug}/media/{path}`).
  - `POST /api/projects/{slug}/ai` — Upsert an AI agent conversation entry by `id` into `.feeds/ai.json`.
  - `POST /api/projects/{slug}/github/refresh` — Trigger an on-demand GitHub GraphQL pull into `.feeds/github.json`.

---

## 9. Open Design & Architecture Topics (For Next Phases)

1. **Web UI Editing Boundary & `vrtti` Sync Layering:**
   - Settle whether ProjectBoard cards in the browser remain read-only views (aside from `[ ]` checkbox clicks and `+ Add todo…`) that open `vrtti` (`#note=<vrttiId>`) for full prose editing, while keeping `vrtti` sync cleanly layered on top of `_board/` disk files so pure-disk + REST API works standalone from day one.
   - Decide how brand-new notes created directly inside `vrtti`'s `board` space behave (e.g., matching `<slug> / <file>` to attach to an existing project, and routing unprefixed notes to an `Inbox` project vs. leaving them unlinked).
   - Add a small `#note=<docId>` deep-link handler in `vrtti` so clicking a card in ProjectBoard opens that exact note on desktop, VM, laptop, or phone.
2. **Exact Payload Details & Error Shapes:**
   - Flesh out concrete request/response JSON shapes (e.g., how `PATCH .../todos` identifies a checklist line cleanly, and clear human/agent-readable validation errors).
3. **GitHub Polling Cadence & Refresh UX:**
   - Tune background polling intervals, manual refresh action, and quiet stale/error indicators when offline or rate-limited.
4. **In-App Project & Gallery Authoring Flows:**
   - UI flows for creating/renaming projects, picking Mariana accents, uploading cover images and Bento gallery photos (including snapping/uploading from a phone), binding `"github": "owner/repo"`, and editing photo captions.
5. **Real-Device Phone Refinements:**
   - Ergonomic adjustments after daily pocket use of the 2-state overview + `Focus Alone` + bottom thumb bar.
