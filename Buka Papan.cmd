@echo off
title Papan Konten BeginNerd
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Pasang dari https://nodejs.org lalu coba lagi.
  pause
  exit /b 1
)
node server.mjs --buka
if errorlevel 1 pause
