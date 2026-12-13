@echo off
rem Start PracCalc Financial with a console window, for troubleshooting.
setlocal
cd /d "%~dp0"
set "PY=python\python.exe"
if not exist "%PY%" set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
    echo Python was not found in the "python" or ".venv" folder here.
    pause
    exit /b 1
)
"%PY%" -m praccalc_fin %*
echo.
echo PracCalc Financial has closed. Exit code: %errorlevel%
pause
