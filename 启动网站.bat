@echo off
setlocal
set "PORT=8768"
pushd "%~dp0"
py -3 -c "import sys; assert sys.version_info.major == 3" >nul 2>&1
if not errorlevel 1 (
    py -3 serve.py --port %PORT% --open
    goto finish
)
python -c "import sys; assert sys.version_info.major == 3" >nul 2>&1
if not errorlevel 1 (
    python serve.py --port %PORT% --open
    goto finish
)
echo Python 3 was not found. Install Python 3 and run this file again.
echo You can also open dist\index.html directly in a browser.
:finish
popd
pause
endlocal
