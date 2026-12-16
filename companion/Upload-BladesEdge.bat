@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Upload-BladesEdge.ps1" %*
pause