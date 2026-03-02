# ─────────────────────────────────────────────────────────────────────────────
# HealthTrack — Windows Dev Environment Bootstrapper
# Usage: Right-click → "Run with PowerShell"
#        Or in a terminal: powershell -ExecutionPolicy Bypass -File .\start.ps1
# ─────────────────────────────────────────────────────────────────────────────

# ─── Helpers ──────────────────────────────────────────────────────────────────
function Write-Step { param($msg) Write-Host "`n>>> $msg" -ForegroundColor Cyan }
function Write-OK   { param($msg) Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn { param($msg) Write-Host "  [!]  $msg" -ForegroundColor Yellow }
function Write-Err  { param($msg) Write-Host "  [X]  $msg" -ForegroundColor Red }

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

# ─── 0. Check Node.js ─────────────────────────────────────────────────────────
Write-Step "Step 0 — Checking for Node.js"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Err "Node.js is not installed or not on PATH."
    Write-Warn "Download and install it from: https://nodejs.org/en/download"
    Write-Warn "After installing, restart your terminal and run this script again."
    Read-Host "`nPress Enter to exit"
    exit 1
}

$nodeVer = node --version
Write-OK "Node.js $nodeVer is available."

# ─── 1. Check / Install MongoDB ───────────────────────────────────────────────
Write-Step "Step 1 — Checking for MongoDB"

function Refresh-Path {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" +
                [System.Environment]::GetEnvironmentVariable("Path","User")
}

if (Get-Command mongod -ErrorAction SilentlyContinue) {
    $mongoVer = (mongod --version 2>&1 | Select-String "db version").Line
    Write-OK "MongoDB already installed: $mongoVer"
} else {
    Write-Warn "mongod not found. Attempting automatic installation..."

    $installed = $false

    # Try winget (built-in on Windows 10 1709+ / Windows 11)
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Host "  -> Trying winget..." -ForegroundColor Gray
        winget install --id MongoDB.Server -e --accept-package-agreements --accept-source-agreements
        Refresh-Path
        if (Get-Command mongod -ErrorAction SilentlyContinue) { $installed = $true }
    }

    # Try Chocolatey if winget didn't work
    if (-not $installed -and (Get-Command choco -ErrorAction SilentlyContinue)) {
        Write-Host "  -> Trying Chocolatey..." -ForegroundColor Gray
        choco install mongodb -y
        Refresh-Path
        if (Get-Command mongod -ErrorAction SilentlyContinue) { $installed = $true }
    }

    if (-not $installed) {
        Write-Err "Could not install MongoDB automatically."
        Write-Warn ""
        Write-Warn "Please install it manually:"
        Write-Warn "  1. Download from: https://www.mongodb.com/try/download/community"
        Write-Warn "  2. Run the installer (choose 'Complete' setup)"
        Write-Warn "  3. Restart your terminal, then run this script again."
        Write-Warn ""
        Write-Warn "Alternatively, install winget or Chocolatey first:"
        Write-Warn "  winget  -> https://aka.ms/getwinget"
        Write-Warn "  choco   -> https://chocolatey.org/install"
        Read-Host "`nPress Enter to exit"
        exit 1
    }

    $mongoVer = (mongod --version 2>&1 | Select-String "db version").Line
    Write-OK "MongoDB installed successfully: $mongoVer"
}

# ─── 2. Start MongoDB ─────────────────────────────────────────────────────────
Write-Step "Step 2 — Starting MongoDB"

# Ensure default data directory exists
$dataDir = "C:\data\db"
if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
    Write-OK "Created data directory: $dataDir"
}

# Check if MongoDB is already listening on 27017
$mongoRunning = $false
try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $tcp.Connect("127.0.0.1", 27017)
    $tcp.Close()
    $mongoRunning = $true
} catch {}

if ($mongoRunning) {
    Write-OK "MongoDB is already running on port 27017."
} else {
    Start-Process -FilePath "mongod" `
        -ArgumentList "--dbpath `"$dataDir`" --port 27017" `
        -WindowStyle Minimized
    Write-OK "MongoDB started (minimised window). Data dir: $dataDir"
    Start-Sleep -Seconds 2  # give mongod a moment to bind the port
}

# ─── 3. Backend ───────────────────────────────────────────────────────────────
Write-Step "Step 3 — Starting Backend (port 5000)"

$backendPath = Join-Path $Root "backend"

if (-not (Test-Path $backendPath)) {
    Write-Err "Backend directory not found at: $backendPath"
    Read-Host "`nPress Enter to exit"
    exit 1
}

$backendScript = @"
`$Host.UI.RawUI.WindowTitle = 'HealthTrack — Backend'
Set-Location '$backendPath'
Write-Host '--- Installing backend dependencies ---' -ForegroundColor Cyan
npm install
Write-Host '--- Starting backend server ---' -ForegroundColor Green
npm start
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendScript
Write-OK "Backend launched in a new window."

# Give npm install a head-start before the frontend starts
Start-Sleep -Seconds 3

# ─── 4. Frontend ──────────────────────────────────────────────────────────────
Write-Step "Step 4 — Starting Frontend (port 5173)"

$frontendPath = Join-Path $Root "frontend"

if (-not (Test-Path $frontendPath)) {
    Write-Err "Frontend directory not found at: $frontendPath"
    Read-Host "`nPress Enter to exit"
    exit 1
}

$frontendScript = @"
`$Host.UI.RawUI.WindowTitle = 'HealthTrack — Frontend'
Set-Location '$frontendPath'
Write-Host '--- Installing frontend dependencies ---' -ForegroundColor Cyan
npm install
Write-Host '--- Starting frontend dev server ---' -ForegroundColor Green
npm run dev
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendScript
Write-OK "Frontend launched in a new window."

# ─── Done ─────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "╔══════════════════════════════════════════════════╗" -ForegroundColor Magenta
Write-Host "║        HealthTrack — Dev Environment Ready       ║" -ForegroundColor Magenta
Write-Host "║                                                  ║" -ForegroundColor Magenta
Write-Host "║  Frontend  ->  http://localhost:5173             ║" -ForegroundColor Magenta
Write-Host "║  Backend   ->  http://localhost:5000             ║" -ForegroundColor Magenta
Write-Host "║  MongoDB   ->  mongodb://localhost:27017         ║" -ForegroundColor Magenta
Write-Host "║                                                  ║" -ForegroundColor Magenta
Write-Host "║  Close the backend / frontend windows to stop.   ║" -ForegroundColor Magenta
Write-Host "╚══════════════════════════════════════════════════╝" -ForegroundColor Magenta
Write-Host ""
