@echo off
rem Start PracCalc Financial (Law Sir).
rem  Portable package: uses the signed Python in the "python" folder - nothing to install.
rem  Source checkout: uses .venv (py -3.13 -m venv .venv, then .venv\Scripts\pip install -r requirements-lock.txt).
setlocal
cd /d "%~dp0"
if exist "python\pythonw.exe" (
    start "" "python\pythonw.exe" -m praccalc_fin %*
    exit /b 0
)
if exist ".venv\Scripts\pythonw.exe" (
    start "" ".venv\Scripts\pythonw.exe" -m praccalc_fin %*
    exit /b 0
)
echo Python was not found in the "python" or ".venv" folder here.
echo Download the portable package (PracCalcFinancial-portable-win64-v*.zip), unzip it and run run.bat.
pause
exit /b 1
