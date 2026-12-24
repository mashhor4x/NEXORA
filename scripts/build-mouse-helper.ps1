param(
  [string]$OutDir = (Join-Path $PSScriptRoot '..\assets\bin')
)
$ErrorActionPreference = 'Stop'
$src = Join-Path $PSScriptRoot 'mouse-helper.cs'
$OutDir = [System.IO.Path]::GetFullPath($OutDir)
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$outExe = Join-Path $OutDir 'nexora-mouse.exe'
if (Test-Path $outExe) { Remove-Item $outExe -Force }
Add-Type -Path $src -OutputAssembly $outExe -OutputType ConsoleApplication
Write-Host "[mouse-helper] built $outExe ($((Get-Item $outExe).Length) bytes)"
