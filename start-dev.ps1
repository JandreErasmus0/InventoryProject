<#
  start-dev.ps1 — start the whole local stack for development.

  Does the following, in order:
    1. Starts the local Supabase stack (Postgres + Studio) via Docker.
    2. Launches the backend API (dotnet) in its own window.
    3. Waits for the API, then seeds sample data IF the database is empty.
    4. Launches the frontend (Vite) in its own window.
    5. Opens the app in your browser.

  Usage (from anywhere):
    powershell -ExecutionPolicy Bypass -File "C:\Work\InventoryProject\start-dev.ps1"

  Requirements: Docker Desktop running, .NET SDK, Node.js.
#>

$ErrorActionPreference = "Stop"

$root     = $PSScriptRoot
$apiDir   = Join-Path $root "server\InventoryApp.Api"
$clientDir= Join-Path $root "client"
$apiUrl   = "http://localhost:5105"
$webUrl   = "http://localhost:5173"

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

# 1. Local Supabase (Docker). Blocks until the stack is ready; fast if already up.
Write-Step "Starting local Supabase (Docker)..."
Push-Location $root
try {
    docker info *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Docker does not appear to be running. Please start Docker Desktop and re-run." -ForegroundColor Red
        return
    }
    npx --yes supabase start
} finally {
    Pop-Location
}

# 2. Backend API in its own window.
Write-Step "Launching backend API..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$apiDir'; dotnet run" | Out-Null

# 3. Wait for the API to be healthy.
Write-Step "Waiting for the API to be ready..."
$deadline = (Get-Date).AddSeconds(150)
$apiReady = $false
while ((Get-Date) -lt $deadline) {
    try {
        Invoke-RestMethod -Uri "$apiUrl/api/health" -TimeoutSec 3 | Out-Null
        $apiReady = $true
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}
if (-not $apiReady) {
    Write-Host "API did not become ready in time. Check its window for errors." -ForegroundColor Red
    return
}
Write-Host "API is up." -ForegroundColor Green

# 4. Seed sample data only if the inventory is empty.
Write-Step "Checking whether to seed sample data..."
$existing = Invoke-RestMethod -Uri "$apiUrl/api/items"
if ($existing.Count -gt 0) {
    Write-Host "Data already present ($($existing.Count) items) — skipping seed." -ForegroundColor Yellow
} else {
    Write-Host "Empty database — seeding sample data..."
    $seedItems = @(
        @{ name = "Steel Plate"; unit = "each"; quantityInStock = 10; reorderLevel = 4 },
        @{ name = "Bolt";        unit = "each"; quantityInStock = 30; reorderLevel = 20 },
        @{ name = "Axle";        unit = "each"; quantityInStock = 3;  reorderLevel = 2 }
    )
    foreach ($item in $seedItems) {
        Invoke-RestMethod -Uri "$apiUrl/api/items" -Method Post -ContentType "application/json" `
            -Body ($item | ConvertTo-Json) | Out-Null
    }

    # Look up the generated ids by name so the recipe references the right items.
    $items = Invoke-RestMethod -Uri "$apiUrl/api/items"
    $id = @{}
    foreach ($i in $items) { $id[$i.name] = $i.id }

    $recipe = @{
        name           = "1100L Diesel Cart"
        description    = "Standard diesel cart"
        outputQuantity = 1
        components     = @(
            @{ itemId = $id["Steel Plate"]; quantityRequired = 2 },
            @{ itemId = $id["Bolt"];        quantityRequired = 4 },
            @{ itemId = $id["Axle"];        quantityRequired = 1 }
        )
    }
    Invoke-RestMethod -Uri "$apiUrl/api/recipes" -Method Post -ContentType "application/json" `
        -Body ($recipe | ConvertTo-Json -Depth 5) | Out-Null
    Write-Host "Seeded 3 items and 1 recipe." -ForegroundColor Green
}

# 5. Frontend in its own window, then open the browser.
Write-Step "Launching frontend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$clientDir'; npm run dev" | Out-Null

Write-Step "Waiting for the frontend, then opening the browser..."
$deadline = (Get-Date).AddSeconds(60)
while ((Get-Date) -lt $deadline) {
    try {
        Invoke-WebRequest -Uri $webUrl -TimeoutSec 3 -UseBasicParsing | Out-Null
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}
Start-Process $webUrl

Write-Host "`nAll set!" -ForegroundColor Green
Write-Host "  App:            $webUrl"
Write-Host "  API:            $apiUrl"
Write-Host "  Supabase Studio: http://127.0.0.1:54323"
Write-Host "`nThe API and frontend run in their own windows. Close them (or Ctrl+C) to stop."
Write-Host "To stop the database:  npx supabase stop"
