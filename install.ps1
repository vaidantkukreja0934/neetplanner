<#
# NeetPlanner installer — Windows (PowerShell)
#
# STATUS: EXPERIMENTAL / NOT VERIFIED ON WINDOWS.
# The Linux/macOS installer (install.sh) is the fully tested path. This
# script mirrors its behavior but has not been run on a real Windows
# machine yet; treat it as a convenience script and keep the manual
# Windows steps in docs/installation.md as the reference.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File install.ps1
#   powershell -ExecutionPolicy Bypass -File install.ps1 -InstallDir D:\neet
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Version v1.0.3 -Yes
#   $env:NEET_USERNAME="student"; $env:NEET_PASSWORD="..."; .\install.ps1
#
# Safety guarantees match install.sh: nothing is ever deleted, an existing
# installation is never overwritten without confirmation, and the first
# account password is never written to history (read via secure prompt).
#>

param(
  [string]$InstallDir = "",
  [string]$Version = "v1.0.4",
  [switch]$Yes,
  [string]$UserName = "",
  [string]$DisplayName = ""
)

$ErrorActionPreference = "Stop"
$Owner = "vaidantkukreja0934"
$Repo = "neetplanner"
$V1_0_0_Sha256 = "bda2fc42c8f33989856f6461aebeb47d4c284f2b5de36ebc9df5f26ecce769dd"

if (-not $InstallDir) { $InstallDir = Join-Path $HOME "neet-planner-release" }
$Asset = "neet-planner-$($Version.TrimStart('v')).tar.gz"
$DownloadBase = "https://github.com/$Owner/$Repo/releases/download"

function Write-Step([string]$Message) { Write-Host "[NeetPlanner] $Message" -ForegroundColor Cyan }
function Write-Warn([string]$Message) { Write-Host "[NeetPlanner] WARNING: $Message" -ForegroundColor Yellow }
function Exit-WithError([string]$Message) {
  Write-Host "[NeetPlanner] ERROR: $Message" -ForegroundColor Red
  exit 1
}

# ---- prerequisites ----------------------------------------------------------
foreach ($cmd in "curl", "tar") {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Exit-WithError "missing required tool: $cmd. Install it (Windows 10+ includes curl and tar) and run again."
  }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Exit-WithError "Node.js was not found. Install Node.js 22 or newer from https://nodejs.org and run again."
}
$nodeMajor = [int]((node --version) -replace 'v', '' -split '\.')[0]
if ($nodeMajor -lt 22) { Exit-WithError "Node.js $((node --version)) is too old; NeetPlanner requires 22 or newer." }
Write-Step "Node.js $((node --version)) detected (required: 22+)."

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Exit-WithError "npm was not found. Use the Node.js installer which includes npm."
}

# ---- directory handling ------------------------------------------------------
if (Test-Path $InstallDir) {
  if (-not (Test-Path (Join-Path $InstallDir "*"))) {
    # empty dir is fine
  } elseif ($Yes) {
    Write-Warn "$InstallDir already exists and is not empty; application files will be refreshed, data/ and uploads/ will be left untouched."
  } else {
    Write-Warn "$InstallDir already exists and is not empty. Refresh application files? data/ and uploads/ will be left untouched."
    $answer = Read-Host "Continue? [y/N]"
    if ($answer -notmatch '^(y|Y|yes|YES)$') { Exit-WithError "installation cancelled." }
  }
}
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null

# ---- download + checksum -------------------------------------------------------
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("neet-install-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

try {
  $assetUrl = "$DownloadBase/$Version/$Asset"
  Write-Step "Downloading $Repo $Version ($Asset) ..."
  curl.exe -fsSL -o (Join-Path $tmp $Asset) $assetUrl
  if ($LASTEXITCODE -ne 0) { Exit-WithError "download failed: $assetUrl" }

  $expected = ""
  $manifestUrl = "$DownloadBase/$Version/checksums.txt"
  try {
    $mf = (Invoke-WebRequest -UseBasicParsing -Uri $manifestUrl -TimeoutSec 20).Content
    $expected = (($mf -split "`n") | Where-Object { $_ -match [regex]::Escape($Asset) } | Select-Object -First 1) -split '\s+' | Select-Object -First 1
    if (-not $expected) { Exit-WithError "checksum manifest does not list $Asset" }
  } catch {
    if ($Version -eq "v1.0.0") { $expected = $V1_0_0_Sha256 }
    else { Exit-WithError "could not fetch checksum manifest for $Version; refusing to install without verification." }
  }

  $actual = (Get-FileHash -Algorithm SHA256 -Path (Join-Path $tmp $Asset)).Hash.ToLower()
  if ($actual -ne $expected.ToLower()) {
    Exit-WithError "checksum mismatch for $Asset (expected $expected, got $actual). Download removed; nothing was installed."
  }
  Write-Step "Checksum verified ($actual)."

  # ---- extract ------------------------------------------------------------------
  Write-Step "Extracting to $InstallDir ..."
  tar.exe -xzf (Join-Path $tmp $Asset) -C $tmp
  if ($LASTEXITCODE -ne 0) { Exit-WithError "extraction failed; the archive may be corrupt." }

  $src = Get-ChildItem -Path $tmp -Directory | Select-Object -First 1
  if (-not $src) { $src = $tmp }
  Get-ChildItem -Path $src.FullName -Force | ForEach-Object {
    if ($_.Name -notmatch '^\.\.?$' -and
        $_.Name -notin @('.git', '.backups', 'node_modules', 'dist', '.env', 'data', 'uploads')) {
      Copy-Item -Path $_.FullName -Destination $InstallDir -Recurse -Force
    }
  }

  # ---- dependencies + build ------------------------------------------------------
  Write-Step "Installing backend dependencies (npm ci) ..."
  Push-Location (Join-Path $InstallDir "backend")
  npm ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Exit-WithError "backend dependency installation failed." }
  Pop-Location

  Write-Step "Installing frontend dependencies (npm ci) ..."
  Push-Location (Join-Path $InstallDir "frontend")
  npm ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Exit-WithError "frontend dependency installation failed." }
  Write-Step "Building the frontend ..."
  npm run build
  if ($LASTEXITCODE -ne 0) { Exit-WithError "frontend build failed." }
  Pop-Location

  # ---- first account ----------------------------------------------------------------
  $dbFile = Join-Path $InstallDir "data\neet-planner.db"
  function Test-DbHasUser([string]$File) {
    if (-not (Test-Path $File)) { return $false }
    Push-Location (Join-Path $InstallDir "backend")
    $env:DB_FILE = $File
    try {
      & node -e 'const D=require("better-sqlite3");let db,u=0;try{db=new D(process.env.DB_FILE,{readonly:true});u=db.prepare("SELECT 1 FROM auth_users LIMIT 1").get()?1:0}catch(e){}try{if(db)db.close()}catch(e){}process.exit(u?0:1)' 2>$null
      return ($LASTEXITCODE -eq 0)
    } catch {
      return $false
    } finally {
      Remove-Item Env:DB_FILE -ErrorAction SilentlyContinue
      Pop-Location
    }
  }

  # Environment variables support automated installs; no -Password parameter exists.
  if (-not $UserName) { $UserName = $env:NEET_USERNAME }
  if (-not $DisplayName) { $DisplayName = $env:NEET_DISPLAY_NAME }
  $envPassword = $env:NEET_PASSWORD

  if (Test-DbHasUser $dbFile) {
    Write-Step "An account already exists at $dbFile — skipping first-account creation."
  } else {
    if (-not $UserName) { $UserName = Read-Host "Choose a username (letters, digits, . _ -)" }
    if (-not $DisplayName) { $DisplayName = Read-Host "Display name (optional)" }
    if ($envPassword) {
      $Password = $envPassword
      $confirmPlain = $Password
      Write-Step "Using first-account password supplied through the environment."
    } else {
      $secure = Read-Host "Choose a password (min 6 chars)" -AsSecureString
      $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
      $confirm = Read-Host "Confirm password" -AsSecureString
      $confirmPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($confirm))
    }
    if ($Password -ne $confirmPlain) { Exit-WithError "passwords do not match." }

    # Validate with the same rules as backend/scripts/create-user.js, before DB init.
    if ($UserName -notmatch '^[A-Za-z0-9._-]{1,64}$') { Exit-WithError "invalid username: use only letters, numbers, '.', '_' and '-' (max 64 characters)." }
    if ($DisplayName.Length -gt 80) { Exit-WithError "display name is too long (maximum 80 characters)." }
    if ($Password.Length -lt 6 -or $Password.Length -gt 256) { Exit-WithError "password must be 6-256 characters." }
    if ($UserName -match "`n" -or $DisplayName -match "`n" -or $Password -match "`n") { Exit-WithError "credentials cannot contain newlines." }
    $confirmPlain = $null

    Write-Step "Initializing the database and creating the first account ..."
    $initPort = 39333
    $logFile = Join-Path $tmp "init-server.log"
    $env:DATA_DIR = Join-Path $InstallDir "data"
    $env:UPLOAD_DIR = Join-Path $InstallDir "uploads"
    $env:PORT = "$initPort"
    $env:HOST = "127.0.0.1"
    $server = Start-Process -FilePath "node" -ArgumentList "index.js" -WorkingDirectory (Join-Path $InstallDir "backend") -PassThru -RedirectStandardOutput $logFile -RedirectStandardError $logFile -WindowStyle Hidden

    $ready = $false
    for ($i = 0; $i -lt 60; $i++) {
      try { Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$initPort/api/health" -TimeoutSec 2 | Out-Null; $ready = $true; break } catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) {
      if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
      Exit-WithError "the application did not become ready during setup (see $logFile)."
    }

    $lines = @($UserName, $DisplayName, $Password, $Password) -join "`n"
    $lines | npm run create-user --prefix (Join-Path $InstallDir "backend")
    if ($LASTEXITCODE -ne 0) {
      if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
      Exit-WithError "first-account creation failed. The application is installed; run 'npm run create-user' inside the backend folder after starting it."
    }

    if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
    Remove-Item Env:DATA_DIR, Env:UPLOAD_DIR, Env:PORT, Env:HOST -ErrorAction SilentlyContinue
    $Password = $null
    $envPassword = $null
  }

  # ---- done ------------------------------------------------------------------------
  Write-Step "Installation complete."
  Write-Host @"

  NeetPlanner $Version is installed at: $InstallDir

  Start it:
      cd "$InstallDir\backend"
      npm start

  Then open:  http://localhost:3001
  (Sign in with the account you just created.)

  Data locations:
      database   $InstallDir\data\neet-planner.db
      uploads    $InstallDir\uploads

  Stop it: press Ctrl+C in the terminal running the server.

  More help: https://github.com/$Owner/$Repo/blob/main/docs/installation.md
"@
} finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
