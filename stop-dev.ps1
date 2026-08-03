<#
  stop-dev.ps1 — stop the local dev stack started by start-dev.ps1.

  Stops the local Supabase (Docker) stack and the dotnet API / Vite frontend
  processes. Note: this stops ALL running dotnet and node/vite dev processes on
  this machine, so close other such work first if you don't want it stopped.

  Usage:
    powershell -ExecutionPolicy Bypass -File "C:\Work\InventoryProject\stop-dev.ps1"
#>

$root = $PSScriptRoot

Write-Host "==> Stopping local Supabase..." -ForegroundColor Cyan
Push-Location $root
try { npx --yes supabase stop } finally { Pop-Location }

Write-Host "==> Stopping API (dotnet) and frontend (node/vite)..." -ForegroundColor Cyan
Get-Process dotnet -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process node   -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "Done." -ForegroundColor Green
