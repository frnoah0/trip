@echo off
cd /d "%~dp0"
set TRIP_PORT=3040
start "" "http://127.0.0.1:3040/"
call start.cmd
