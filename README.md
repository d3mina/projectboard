# ProjectBoard — Visual Multi-Project Overview Prototypes

Zero-build HTML/CSS/ES-module exploration prototypes for a **column-per-project** personal overview dashboard (non-Kanban), targeting a **27" widescreen monitor** and scaling fluidly down to tablets and phones.

## Round 5 — Discord-Style Virtual Workspaces, Height-Resizable Minimap & Git Integration

All Round-5 prototypes lock in:
- **Left Discord-style narrow Workspaces rail:** Virtual desktops (`ALL`, `DEV`, `IRL`, `NEXT`, `⊞` manage membership, `＋` create workspace, `Alt+1..4` hotkeys) where one project can live in multiple workspaces and each workspace independently remembers its own project order, column widths, and shelved state
- **Taller, bottom-resizable simple Minimap:** Drag the bottom border of the Minimap row to resize height (`24px`–`130px`), roll mouse wheel over Minimap to scroll horizontally, or click/drag to pan
- **Compact left quick-resize (`Fit`, `Equal`, `Compact`, `Wide`)** as minimal icons (`M`, `O`) or a single compact dropdown (`N`)
- **Small right search box** (`84px`) that widens smoothly (`235px`) when tapped/focused
- **Project is just project:** Dropped project-type badges, Focus 1st, Today Strip, and foldable cards

### Git Visual Explorations
- **[Prototype M — In-Stack Git Commit Card + 4-Icon Resize (`13-git-card-workspaces.html`)](./13-git-card-workspaces.html)**
- **[Prototype N — Docked Under-Header Git Seam + 14-Day Sparkbar + Dropdown Resize (`14-git-drawer-header.html`)](./14-git-drawer-header.html)**
- **[Prototype O — Working-Tree Dirty Files + Ahead Badge + Agent/Human Diff Timeline (`15-git-timeline-diff.html`)](./15-git-timeline-diff.html)**
