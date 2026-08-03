# Deploying to Render

The database is already hosted on **Supabase**. This guide deploys the **API** and
**frontend** to [Render](https://render.com) using the `render.yaml` blueprint in this repo.

Result:
- `inventory-api` — the ASP.NET Core API (Docker web service)
- `inventory-web` — the React frontend (static site)

> The free API service **sleeps after ~15 minutes idle** and takes ~1 minute to wake on the
> next request. Your data is safe on Supabase regardless. This matches the "okay to be idle"
> requirement; if cold starts become annoying later, we can add an API keepalive.

## Prerequisites

- This branch merged to `main` (so `render.yaml` and the Dockerfile are on `main`).
- A free Render account (sign in with GitHub).
- Your Supabase **session-pooler** connection string (Supabase → Connect → *Session pooler* →
  URI, with your DB password filled in).

## Step 1 — Create the services from the blueprint

1. In Render: **New → Blueprint**.
2. Select the `JandreErasmus0/InventoryProject` repo. Render reads `render.yaml` and shows
   two services to create.
3. It will prompt for the values below. Enter what you can now; the two URL-based ones are
   set in Step 3.

| Service | Variable | Value |
|---------|----------|-------|
| inventory-api | `ConnectionStrings__Default` | your Supabase session-pooler URI |
| inventory-api | `Seed__AdminEmail` | the first admin's email |
| inventory-api | `Seed__AdminPassword` | a strong password (min 8 chars) |
| inventory-api | `Cors__Origins` | leave blank for now |
| inventory-web | `VITE_API_BASE` | leave blank for now |

`Jwt__Key` is generated automatically by Render.

4. Click **Apply**. The first build/deploy starts.

## Step 2 — Note the two URLs

After the first deploy, Render assigns URLs like:

- API: `https://inventory-api.onrender.com`
- Web: `https://inventory-web.onrender.com`

(They may have a random suffix if the name is taken — use whatever Render shows.)

## Step 3 — Wire the two URLs together

1. **inventory-web → Environment**: set `VITE_API_BASE` = the **API** URL
   (e.g. `https://inventory-api.onrender.com`). Save → it rebuilds.
2. **inventory-api → Environment**: set `Cors__Origins` = the **Web** URL
   (e.g. `https://inventory-web.onrender.com`, no trailing slash). Save → it redeploys.

## Step 4 — Sign in

Open the **Web** URL and log in with the `Seed__AdminEmail` / `Seed__AdminPassword` you set.
The first request may take ~1 minute if the API was asleep.

Then use the **Users** tab to create the real accounts, and change/rotate the seed admin
password.

## How updates deploy

`autoDeploy` is on: pushing/merging to `main` rebuilds and redeploys both services. Database
schema changes still go through the Supabase migration flow (see the README).

## Troubleshooting

- **Login shows a network error**: the API is probably cold-starting — wait ~1 min and retry.
- **CORS error in the browser console**: `Cors__Origins` on the API must exactly match the web
  URL (scheme + host, no trailing slash).
- **500 on login / "relation does not exist"**: the DB schema isn't deployed — confirm the
  Supabase migrations were applied (see README).
- **Check API logs**: Render → inventory-api → Logs.
