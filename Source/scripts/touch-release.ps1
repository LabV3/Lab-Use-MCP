[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$TargetDir
)

$now = Get-Date

Get-ChildItem -Path $TargetDir -File | ForEach-Object {
    $_.CreationTime = $now
    $_.LastWriteTime = $now
    $_.LastAccessTime = $now
}
