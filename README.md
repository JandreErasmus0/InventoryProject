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
| Database | SQLite for local dev — swap to PostgreSQL (Neon) for production |

## Project layout

```
InventoryProject/
├── server/InventoryApp.Api/   # C# Web API + EF Core
└── client/                    # React + TypeScript frontend
```

## Running locally

You need the **.NET 10 SDK** and **Node.js 20+**.

**1. Start the backend** (creates/migrates the SQLite DB automatically on first run):

```bash
cd server/InventoryApp.Api
dotnet run
```

The API listens on `http://localhost:5105`.

**2. Start the frontend** (in a second terminal):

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

## Database: local vs production

Local development uses **SQLite** (`inventory.db`, created automatically, git-ignored).

Because free hosts often have an ephemeral filesystem, **production should use a managed
database** so data survives restarts and weeks of inactivity. The recommended free option is
**PostgreSQL on [Neon](https://neon.tech)**. To switch:

1. `dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL`
2. In `Program.cs`, replace `options.UseSqlite(...)` with `options.UseNpgsql(...)`.
3. Set the `ConnectionStrings__Default` environment variable to the Neon connection string.
4. Regenerate migrations for the new provider.

## Notes

- The recipe/component model reserves a `ChildRecipeId` field so **sub-assemblies**
  (a recipe used as a component of another recipe) can be added later without a redesign.
- Authentication is not implemented yet — decide between a shared password or per-user logins
  before deploying publicly.
