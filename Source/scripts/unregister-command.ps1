# ==============================================================================
# Lab-Use-MCP - Global Command Removal Script
# Removes 'lab-use-mcp' from user's PATH.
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
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if ($userPath) {
        $filtered = ($userPath -split ';' | Where-Object { $_ -ne "" -and $_ -ne $releaseDir }) -join ';'
        [Environment]::SetEnvironmentVariable("Path", $filtered, "User")
        Write-Host "[OK] Removed '$releaseDir' from User PATH." -ForegroundColor Green
    } else {
        Write-Host "PATH was already empty." -ForegroundColor Yellow
    }
}
catch {
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    Show-Pause
}
