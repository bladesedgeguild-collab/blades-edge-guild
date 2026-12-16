# Blades Edge — companion uploader (Windows PowerShell, no install)
param(
  [switch]$SetupScheduledTask
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $ScriptDir "config.ps1"
$StatePath = Join-Path $ScriptDir ".upload-state.json"

if (-not (Test-Path $ConfigPath)) {
  @"
# Copy to config.ps1 and edit.
`$BE_WowAccountName = "YOUR_WOW_ACCOUNT_FOLDER"
`$BE_UploadToken = "paste-token-from-officers-page"
`$BE_SiteUrl = "https://bladesedgeguild.com"
"@ | Set-Content -Path (Join-Path $ScriptDir "config.example.ps1") -Encoding UTF8
  Write-Host "Create config.ps1 from config.example.ps1 first." -ForegroundColor Yellow
  exit 1
}

. $ConfigPath

$luaPath = "C:\Program Files (x86)\World of Warcraft\_forever_\WTF\Account\$BE_WowAccountName\SavedVariables\BladesEdge.lua"
if ($BE_LuaPath) { $luaPath = $BE_LuaPath }

if (-not (Test-Path $luaPath)) {
  Write-Host "SavedVariables not found: $luaPath" -ForegroundColor Red
  Write-Host "Log into WoW once with the addon, then /reload or logout."
  exit 1
}

$item = Get-Item $luaPath
$lastWrite = $item.LastWriteTimeUtc.ToString("o")

$state = @{ lastUploadWrite = "" }
if (Test-Path $StatePath) {
  $state = Get-Content $StatePath -Raw | ConvertFrom-Json
}

if ($state.lastUploadWrite -eq $lastWrite) {
  Write-Host "No changes since last upload."
  exit 0
}

$uri = "$BE_SiteUrl/api/addon/upload"
$headers = @{
  Authorization = "Bearer $BE_UploadToken"
  "Content-Type" = "text/plain"
}

$body = Get-Content -Path $luaPath -Raw -Encoding UTF8
$response = Invoke-WebRequest -Uri $uri -Method POST -Headers $headers -Body $body -UseBasicParsing

Write-Host $response.Content
@{ lastUploadWrite = $lastWrite } | ConvertTo-Json | Set-Content $StatePath -Encoding UTF8
Write-Host "Upload complete." -ForegroundColor Green

if ($SetupScheduledTask) {
  $taskName = "BladesEdgeAddonUpload"
  $action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$($MyInvocation.MyCommand.Path)`""
  $trigger = New-ScheduledTaskTrigger -Daily -At 3am
  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Force | Out-Null
  Write-Host "Registered daily scheduled task: $taskName"
}