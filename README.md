# InventoryProject

A small inventory + build-planning web app for a small business.

- **Inventory** — track stock items (e.g. steel plates, bolts) with units and reorder levels.
- **Recipes** — define a product as a bill of materials (e.g. a *1100L Diesel Cart* = 2 steel plates + 4 bolts).
- **Build planner** — pick a recipe and a quantity to answer two questions:
  - *How many can I build right now* from current stock?
  - *If I want to make N, what do I need to order?* (shortfall / shopping list)

Built for ~3 users and a small database, on free hosting that survives long idle periods.

## Tech stack

| Layer | Tech |
|-------|------|
| Backend | ASP.NET Core Web API (C#, .NET 10) + Entity Framework Core |
| Frontend | React + TypeScript (Vite) |
| Database | PostgreSQL via **Supabase** (local stack for dev, hosted for production) |

## Project layout

```
InventoryProject/
├── server/InventoryApp.Api/   # C# Web API + EF Core
└── client/                    # React + TypeScript frontend
```

## Running locally

You need the **.NET 10 SDK**, **Node.js 20+**, and **Docker Desktop** (for the local Supabase stack).

### Quick start (one command)

With Docker Desktop running, this starts the database, API, and frontend, seeds sample
data (only if the DB is empty), and opens the app:

```bash
powershell -ExecutionPolicy Bypass -File start-dev.ps1
```

Stop everything with `stop-dev.ps1`. To start the services manually instead, follow the steps below.

**1. Start the local Supabase stack** (Postgres + Studio, via Docker):

```bash
npx supabase start
```

This runs Postgres on `127.0.0.1:54322` (the connection string in
`appsettings.Development.json`) and Supabase Studio on `http://127.0.0.1:54323`.

**2. Start the backend** (applies EF Core migrations to the local DB on startup):

```bash
cd server/InventoryApp.Api
dotnet run
```

The API listens on `http://localhost:5105`.

**3. Start the frontend** (in a second terminal):

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server proxies `/api` calls to the backend.

## API overview

| Method | Route | Purpose |
|--------|-------|---------|
| GET/POST | `/api/items` | List / create stock items |
| PUT/DELETE | `/api/items/{id}` | Update / delete an item |
| GET/POST | `/api/recipes` | List / create recipes (with components) |
| PUT/DELETE | `/api/recipes/{id}` | Update / delete a recipe |
| GET | `/api/recipes/{id}/plan?quantity=N` | Build plan: max buildable now + shortfall to order |

## Database & schema workflow (Supabase)

The database is **PostgreSQL on Supabase**. EF Core (C#) is the source of truth for the
schema; each schema change is exported to SQL under `supabase/migrations/`, and Supabase's
GitHub integration applies those migrations to the **production** database when a branch is
merged into `main`.

- **Local dev:** `npx supabase start` runs Postgres locally; the app auto-applies EF Core
  migrations on startup (Development only).
- **Production:** the app does **not** auto-migrate. Merging to `main` triggers Supabase to
  apply the SQL in `supabase/migrations/`. The app connects using the
  `ConnectionStrings__Default` environment variable set on its host.

### Making a schema change

```bash
cd server/InventoryApp.Api
# 1. change the C# models, then create an EF migration
dotnet ef migrations add <Name>
# 2. export it as SQL for Supabase to deploy (uses the migration's timestamp)
dotnet ef migrations script --idempotent -o ../../supabase/migrations/<timestamp>_<name>.sql
```

> **Important (Windows):** `dotnet ef ... script` writes the file as UTF-8 **with a BOM**,
> which Postgres rejects (`syntax error at or near "CREATE"`). Strip the BOM after generating,
> e.g. in PowerShell:
>
> ```powershell
> $f = "../../supabase/migrations/<timestamp>_<name>.sql"
> [IO.File]::WriteAllText($f, (Get-Content -Raw $f), (New-Object Text.UTF8Encoding $false))
> ```

Commit both the EF migration and the generated SQL, open a PR, and merge to `main`.

### Git / deploy workflow

Work happens on feature branches; `main` is the production/deploy branch for the Supabase
integration (and future integrations). Branch → build → PR → merge to `main` → Supabase
deploys the DB changes.

## Authentication & roles

The API uses its own JWT authentication (users + hashed passwords stored in our own DB).
The React app shows a login screen and attaches the token to every request.

### Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Everything: manage items, recipes, and users |
| **Staff** | View everything + update item **stock counts** (`PATCH /api/items/{id}/stock`) |
| **Viewer** | Read-only: view inventory, recipes, and the build planner |

Endpoints enforce this with `[Authorize(Roles = ...)]`. The frontend also hides/greys out
controls a role can't use (defence in depth — the API is the real gate).

### First admin / configuration

On startup the API seeds an initial admin **if there are no users yet** and these settings
are present:

- `Seed:AdminEmail` / `Seed:AdminPassword`

Local dev values are in `appsettings.Development.json` (`admin@local` / `admin12345`).
The admin then creates the other users in the **Users** tab.

### Required settings in production

Set these as environment variables on the API host:

- `Jwt__Key` — a strong random string, **at least 32 characters** (token signing key)
- `Seed__AdminEmail` / `Seed__AdminPassword` — the first admin to create on first boot
- `ConnectionStrings__Default` — the Supabase connection string

> The `Users` table has RLS enabled (like all our tables) so password hashes are never
> reachable through Supabase's public API.

## Deployment

The database is hosted on Supabase; the API and frontend deploy to **Render** via the
`render.yaml` blueprint. See **[DEPLOY.md](DEPLOY.md)** for the step-by-step guide.

- API: Docker web service (`server/InventoryApp.Api/Dockerfile`)
- Frontend: static site built from `client/`
- Production config via env vars: `ConnectionStrings__Default`, `Jwt__Key`,
  `Seed__AdminEmail`, `Seed__AdminPassword`, `Cors__Origins` (API) and `VITE_API_BASE` (web).

## Notes

- The recipe/component model reserves a `ChildRecipeId` field so **sub-assemblies**
  (a recipe used as a component of another recipe) can be added later without a redesign.
