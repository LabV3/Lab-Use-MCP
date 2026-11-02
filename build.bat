@echo off
setlocal enabledelayedexpansion

title Building Lab-Use-MCP

echo ========================================================
echo       Building Lab-Use-MCP (C++ / Node.js)
echo ========================================================

set "ROOT_DIR=%~dp0"
set "SOURCE_DIR=%ROOT_DIR%Source"
set "RELEASE_DIR=%ROOT_DIR%Release"

if not exist "%RELEASE_DIR%" (
    mkdir "%RELEASE_DIR%"
)

cd /d "%SOURCE_DIR%"

echo [1/5] Checking dependencies in Source...
if not exist "%SOURCE_DIR%\node_modules\esbuild" (
    echo Installing required dev dependencies via npm...
    call npm install --no-fund --no-audit
    if !ERRORLEVEL! neq 0 (
        echo [ERROR] npm install failed!
        pause
        exit /b !ERRORLEVEL!
    )
)

echo [2/5] Compiling TypeScript source to Release/index.js...
if exist "%SOURCE_DIR%\node_modules\esbuild\bin\esbuild" (
    node "%SOURCE_DIR%\node_modules\esbuild\bin\esbuild" src/index.ts --bundle --platform=node --target=node20 --format=esm --outfile="%RELEASE_DIR%\index.js"
) else (
    call npx esbuild src/index.ts --bundle --platform=node --target=node20 --format=esm --outfile="%RELEASE_DIR%\index.js"
)

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] esbuild compilation failed with error %ERRORLEVEL%!
    echo.
    pause
    exit /b %ERRORLEVEL%
)

echo [3/5] Syncing native binary and launcher assets...
if exist "%SOURCE_DIR%\native\ax_native.node" (
    copy /Y "%SOURCE_DIR%\native\ax_native.node" "%RELEASE_DIR%\ax_native.node" >nul
) else if exist "C:\Program Files\ZCode\resources\tools\cua-helper\build\Release\ax_native.node" (
    copy /Y "C:\Program Files\ZCode\resources\tools\cua-helper\build\Release\ax_native.node" "%RELEASE_DIR%\ax_native.node" >nul
)

if not exist "%RELEASE_DIR%\package.json" (
    echo {"name":"lab-use-mcp","version":"1.0.0","type":"module","main":"index.js","bin":{"lab-use-mcp":"./index.js"}} > "%RELEASE_DIR%\package.json"
)

if not exist "%RELEASE_DIR%\lab-use-mcp.cmd" (
    echo @echo off > "%RELEASE_DIR%\lab-use-mcp.cmd"
    echo node "%%~dp0index.js" %%* >> "%RELEASE_DIR%\lab-use-mcp.cmd"
)

echo [4/5] Syncing configuration and scripts...
if exist "%SOURCE_DIR%\mcp-config-sample.json" (
    copy /Y "%SOURCE_DIR%\mcp-config-sample.json" "%RELEASE_DIR%\mcp-config-sample.json" >nul
)

if exist "%SOURCE_DIR%\scripts\register-command.ps1" (
    copy /Y "%SOURCE_DIR%\scripts\register-command.ps1" "%RELEASE_DIR%\register-command.ps1" >nul
    copy /Y "%SOURCE_DIR%\scripts\unregister-command.ps1" "%RELEASE_DIR%\unregister-command.ps1" >nul
)

echo [5/5] Updating file timestamps to current date and time...
if exist "%SOURCE_DIR%\scripts\touch-release.ps1" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%SOURCE_DIR%\scripts\touch-release.ps1" -TargetDir "%RELEASE_DIR%"
)

echo ========================================================
echo   [SUCCESS] Build Complete! Output ready in:
echo   %RELEASE_DIR%
echo ========================================================
echo.
pause
