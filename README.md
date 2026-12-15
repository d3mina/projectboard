# ProjectBoard

Personal, non-Kanban **column-per-project** overview dashboard targeting a **27" widescreen monitor** and scaling down to phones (`<= 768px`) on the go.

- **App (`v1`, `.NET 11`):** [src/ProjectBoard/](./src/ProjectBoard/) serves the zero-build ES-module web UI and a disk-first REST API backed directly by `_board/` (no database).
- **Design Spec:** [DESIGN.md](./DESIGN.md) covers the UI/UX design, `_board/` layout, future `vrtti` sync design, and REST API.
- **Static Reference Prototype:** [prototype/index.html](./prototype/index.html) is kept untouched as the standalone visual/interaction reference.

## Quick Start (Docker / GHCR)

```bash
docker run -d \
  --name projectboard \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -e PROJECTBOARD_TOKEN=your-secret-token \
  -v "$(pwd)/_board:/data/_board" \
  ghcr.io/d3mina/projectboard:latest
```

Or with [docker-compose.yml](./docker-compose.yml):

```bash
PROJECTBOARD_TOKEN=your-secret-token docker compose up -d
```

Point Caddy at `http://127.0.0.1:8080` (health endpoint: `GET /api/health`). On first boot, ProjectBoard creates `_board/` with an empty `ALL` workspace ready for your projects. Omit `PROJECTBOARD_TOKEN` only if you want open local-only access without a login gate.

## Quick Start (Local .NET 11)

```bash
export PROJECTBOARD_DATA_DIR=./_board
export PROJECTBOARD_TOKEN=dev-secret   # optional; omit for open local mode
dotnet run --project src/ProjectBoard
```

## Agent API

Pass `Authorization: Bearer <PROJECTBOARD_TOKEN>` on `/api/*` requests. Fetch `GET /api/llms.txt` for a live Markdown cheat sheet of routes and active workspace/project slugs.
