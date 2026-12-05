@echo off
cd /d "%~dp0"
set DEMO_MODE=1
set NODE_ENV=development
set DB_PATH=./data/demo.sqlite
set PORT=8080
start "" http://localhost:8080
node server.mjs
pause
