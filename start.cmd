@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  "C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1221-1159-0_26.1221.1159.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe" server.js %*
) else (
  node server.js %*
)
pause
