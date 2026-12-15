# ProjectBoard

Personal, non-Kanban **column-per-project** overview dashboard targeting a **27" widescreen monitor** and scaling down to phones (`<= 768px`) on the go.

- **App (`v1`, `.NET 11`):** [src/ProjectBoard/](./src/ProjectBoard/) serves the zero-build ES-module web UI and a disk-first REST API backed directly by `_board/` (no database).
- **Design Spec:** [DESIGN.md](./DESIGN.md) covers the UI/UX design, `_board/` layout, future `vrtti` sync design, and REST API.
- **Static Reference Prototype:** [prototype/index.html](./prototype/index.html) is kept untouched as the standalone visual/interaction reference.

## Quick Start (Local)

```bash
export PROJECTBOARD_DATA_DIR=./_board
export PROJECTBOARD_TOKEN=dev-secret   # optional; omit for open local mode
dotnet run --project src/ProjectBoard
```

Open `http://localhost:5000` (or the URL printed by ASP.NET Core). On first boot, ProjectBoard creates `_board/` with an empty `ALL` workspace ready for your projects.

## Docker (Behind Caddy)

```bash
PROJECTBOARD_TOKEN=your-secret-token docker compose up -d --build
```

Point Caddy at `http://127.0.0.1:8080` (health endpoint: `GET /api/health`).

## Agent API

Pass `Authorization: Bearer <PROJECTBOARD_TOKEN>` on `/api/*` requests. Fetch `GET /api/llms.txt` for a live Markdown cheat sheet of routes and active workspace/project slugs.
