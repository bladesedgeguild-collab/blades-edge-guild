# Blades Edge companion uploader

Uploads `BladesEdge.lua` from WoW SavedVariables to [bladesedgeguild.com](https://bladesedgeguild.com) when the file changes.

## Setup

1. Install the **Blades Edge** addon from the Officers page download zip into `World of Warcraft\_forever_\Interface\AddOns\`.
2. Log in once, enable sharing in `/be`, then `/reload` or log out so SavedVariables are written.
3. On the site **Officers** page, generate a companion upload token.
4. Copy `config.example.ps1` to `config.ps1` and set:
   - `$BE_WowAccountName` — your `WTF\Account\` folder name
   - `$BE_UploadToken` — token from the Officers page
5. Double-click `Upload-BladesEdge.bat` or run:

```powershell
powershell -ExecutionPolicy Bypass -File .\Upload-BladesEdge.ps1
```

## Optional daily task

```powershell
powershell -ExecutionPolicy Bypass -File .\Upload-BladesEdge.ps1 -SetupScheduledTask
```

Rate limit: one upload per token every 10 minutes.