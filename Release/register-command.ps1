# ==============================================================================
# Lab-Use-MCP - Global Command Registration Script
# Registers 'lab-use-mcp' into the user's PATH so it works globally on any PC.
# Requires NO administrator / UAC elevation!
# ==============================================================================

[CmdletBinding()]
param()

$releaseDir = $PSScriptRoot
if (-not $releaseDir) {
    $releaseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
}

function Show-Pause {
    Write-Host ""
    Write-Host "Drücken Sie eine beliebige Taste zum Beenden..." -ForegroundColor DarkGray
    try {
        $null = [Console]::ReadKey($true)
    } catch {
        Read-Host | Out-Null
    }
}

try {
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host "       Lab-Use-MCP Global Command Setup" -ForegroundColor Cyan
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host "Target Directory: $releaseDir" -ForegroundColor Gray

    # 1. Ensure lab-use-mcp.cmd exists in target directory
    $cmdPath = Join-Path $releaseDir "lab-use-mcp.cmd"
    if (-not (Test-Path $cmdPath)) {
        Write-Host "Creating lab-use-mcp.cmd wrapper..." -ForegroundColor Yellow
        @"
@echo off
node "%~dp0index.js" %*
"@ | Set-Content -Path $cmdPath -Encoding ASCII
    }

    # 2. Get current User PATH
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if (-not $userPath) { $userPath = "" }

    $pathEntries = $userPath -split ';' | Where-Object { $_ -ne "" }

    if ($pathEntries -contains $releaseDir) {
        Write-Host "[OK] '$releaseDir' is already registered in User PATH." -ForegroundColor Green
    } else {
        Write-Host "Adding to User PATH environment variable..." -ForegroundColor Yellow
        $newPath = if ($userPath.TrimEnd(';').Length -gt 0) {
            "$($userPath.TrimEnd(';'));$releaseDir"
        } else {
            $releaseDir
        }
        [Environment]::SetEnvironmentVariable("Path", $newPath, "User")
        Write-Host "[OK] Successfully added to User PATH!" -ForegroundColor Green
    }

    # 3. Update current session PATH so it works immediately
    if (-not ($env:Path -split ';' -contains $releaseDir)) {
        $env:Path = "$($env:Path.TrimEnd(';'));$releaseDir"
    }

    # 4. Broadcast WM_SETTINGCHANGE so other running applications pick it up
    try {
        Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class EnvNotifier {
    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    public static extern IntPtr SendMessageTimeout(
        IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam,
        uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);
}
"@ -ErrorAction SilentlyContinue
        $result = [UIntPtr]::Zero
        [EnvNotifier]::SendMessageTimeout([IntPtr]0xffff, 0x001A, [UIntPtr]::Zero, "Environment", 2, 5000, [ref]$result) | Out-Null
    } catch {}

    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host "  Success! You can now run 'lab-use-mcp' anywhere!" -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host "Example test command:" -ForegroundColor Cyan
    Write-Host "  lab-use-mcp" -ForegroundColor White
    Write-Host "In any MCP client (ZCode, Claude, Cursor), configure command as:" -ForegroundColor Cyan
    Write-Host "  \"command\": \"lab-use-mcp\"" -ForegroundColor White
    Write-Host "========================================================" -ForegroundColor Green
}
catch {
    Write-Host ""
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    Show-Pause
}
