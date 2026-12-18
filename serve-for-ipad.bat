@echo off
cd /d "%~dp0"
title Mila's Room - iPad server
echo.
echo  Mila's Room is being served on port 8080.
echo  On the iPad (same Wi-Fi), open Safari and go to one of these:
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  for /f "tokens=*" %%b in ("%%a") do echo     http://%%b:8080
)
echo.
echo  Close this window to stop.
echo.
where python >nul 2>nul && (python -m http.server 8080 & goto :eof)
where py >nul 2>nul && (py -m http.server 8080 & goto :eof)
where npx >nul 2>nul && (npx --yes http-server -p 8080 -c-1 & goto :eof)
echo  Could not find Python or Node.js on this PC. Install one of them and try again.
pause
