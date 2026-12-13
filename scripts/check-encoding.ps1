$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))

<#
  A UTF-8 BOM breaks JSON parsers. package.json shipped with one, which made
  Turbopack refuse to build the app, so the check is part of the test suite
  rather than a convention nobody enforces.

  CSVs are exempt on purpose: scripts/lib/csv.js writes a BOM so Excel shows
  Nepali product names correctly.
#>

$offenders = @()
Get-ChildItem -Recurse -File -Include *.json,*.ts,*.tsx,*.js,*.mjs,*.cjs,*.css,*.md `
  -Path src, tests, scripts, messages, public, docs -ErrorAction SilentlyContinue |
  ForEach-Object {
    $bytes = [System.IO.File]::ReadAllBytes($_.FullName)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
      $offenders += $_.FullName
    }
  }

foreach ($root in @("package.json", "tsconfig.json", "next.config.ts", "eslint.config.mjs")) {
  if (Test-Path $root) {
    $bytes = [System.IO.File]::ReadAllBytes($root)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
      $offenders += (Resolve-Path $root).Path
    }
  }
}

if ($offenders.Count -gt 0) {
  Write-Host "UTF-8 BOM found (breaks JSON parsing and Next.js builds):" -ForegroundColor Red
  $offenders | ForEach-Object { Write-Host "  $_" }
  exit 1
}

Write-Host "No UTF-8 BOM in source or config files."
exit 0
