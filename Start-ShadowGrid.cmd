@echo off
setlocal
cd /d "%~dp0"
for %%P in ("py -3" "python" "python3") do (
  %%~P -c "import sys;sys.exit(sys.version_info < (3,8))" >nul 2>&1
  if not errorlevel 1 (
    %%~P launch.py
    if errorlevel 1 pause
    exit /b
  )
)
echo Install Python 3.8 or newer from https://www.python.org/downloads/ and run this file again.
pause
