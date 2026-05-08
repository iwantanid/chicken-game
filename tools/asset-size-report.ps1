$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$AssetRoot = Join-Path $Root "assets"
$ReportPath = Join-Path $AssetRoot "asset-size-report.json"

function Format-Bytes($Bytes) {
  if ($Bytes -ge 1GB) { return "{0:N2} GB" -f ($Bytes / 1GB) }
  if ($Bytes -ge 1MB) { return "{0:N2} MB" -f ($Bytes / 1MB) }
  if ($Bytes -ge 1KB) { return "{0:N2} KB" -f ($Bytes / 1KB) }
  return "$Bytes B"
}

function New-Text($CodePoints) {
  return -join ($CodePoints | ForEach-Object { [char]$_ })
}

function ConvertTo-AsciiJson($Json) {
  return [System.Text.RegularExpressions.Regex]::Replace(
    $Json,
    "[^\u0000-\u007F]",
    { param($Match) "\u{0:x4}" -f [int][char]$Match.Value }
  )
}

function To-RelativeAssetPath($FullName) {
  $Relative = $FullName.Substring($Root.Length + 1)
  return $Relative.Replace("\", "/")
}

function New-SizeEntry($File) {
  [pscustomobject]@{
    path = To-RelativeAssetPath $File.FullName
    bytes = [int64]$File.Length
    size = Format-Bytes $File.Length
  }
}

$Files = @(Get-ChildItem -Recurse -File -LiteralPath $AssetRoot)
$TotalSum = ($Files | Measure-Object -Property Length -Sum).Sum
if ($null -eq $TotalSum) { $TotalSum = 0 }
$TotalBytes = [int64]$TotalSum
$ProductionFiles = @($Files | Where-Object { $_.FullName -notmatch "\\assets\\_ai_sheets\\" -and $_.FullName -notmatch "\\assets\\style\\" })
$ProductionSum = ($ProductionFiles | Measure-Object -Property Length -Sum).Sum
if ($null -eq $ProductionSum) { $ProductionSum = 0 }
$ProductionBytes = [int64]$ProductionSum

$FolderSizes = @(
  $Files |
    Group-Object {
      $relative = To-RelativeAssetPath $_.FullName
      $parts = $relative -split "/"
      if ($parts.Length -ge 3) { "assets/$($parts[1])" } else { "assets/(root)" }
    } |
    ForEach-Object {
      $sum = ($_.Group | Measure-Object -Property Length -Sum).Sum
      if ($null -eq $sum) { $sum = 0 }
      $bytes = [int64]$sum
      [pscustomobject]@{
        folder = $_.Name
        files = $_.Count
        bytes = $bytes
        size = Format-Bytes $bytes
      }
    } |
    Sort-Object bytes -Descending
)

$LargestFiles = @(
  $Files |
    Sort-Object Length -Descending |
    Select-Object -First 20 |
    ForEach-Object { New-SizeEntry $_ }
)

$FirstScreenPaths = @(
  "assets/manifest.json",
  "assets/png/eggs/egg_leaf.png",
  "assets/png/eggs/egg_drop.png",
  "assets/backgrounds/room_day.png"
)

$FirstScreenFiles = @(
  foreach ($Path in $FirstScreenPaths) {
    $FullPath = Join-Path $Root ($Path -replace "/", "\")
    if (Test-Path -LiteralPath $FullPath -PathType Leaf) {
      New-SizeEntry (Get-Item -LiteralPath $FullPath)
    } else {
      [pscustomobject]@{
        path = $Path
        bytes = 0
        size = "missing"
      }
    }
  }
)
$FirstScreenSum = ($FirstScreenFiles | Measure-Object -Property bytes -Sum).Sum
if ($null -eq $FirstScreenSum) { $FirstScreenSum = 0 }
$FirstScreenBytes = [int64]$FirstScreenSum

$Warnings = New-Object System.Collections.Generic.List[string]
$LargeAssetWarningPrefix = New-Text @(0x32, 0x4D, 0x42, 0x20, 0xCD08, 0xACFC, 0x20, 0xB300, 0xD615, 0x20, 0xC5D0, 0xC14B, 0x3A, 0x20)
$FirstScreenWarningPrefix = New-Text @(0xCCAB, 0x20, 0xD654, 0xBA74, 0x20, 0xC5D0, 0xC14B, 0x20, 0xC608, 0xC0B0, 0x20, 0x32, 0x4D, 0x42, 0x20, 0xCD08, 0xACFC, 0x3A, 0x20)
foreach ($File in $LargestFiles | Where-Object { $_.bytes -gt 2MB }) {
  $Warnings.Add("$LargeAssetWarningPrefix$($File.path) ($($File.size))") | Out-Null
}
if ($FirstScreenBytes -gt 2MB) {
  $Warnings.Add("$FirstScreenWarningPrefix$(Format-Bytes $FirstScreenBytes)") | Out-Null
}

$Report = [ordered]@{
  generatedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  totalBytes = $TotalBytes
  totalSize = Format-Bytes $TotalBytes
  productionBytes = $ProductionBytes
  productionSize = Format-Bytes $ProductionBytes
  folderSizes = $FolderSizes
  largestFiles = $LargestFiles
  firstScreen = [ordered]@{
    files = $FirstScreenFiles
    totalBytes = $FirstScreenBytes
    totalSize = Format-Bytes $FirstScreenBytes
  }
  warnings = @($Warnings)
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$ReportJson = ConvertTo-AsciiJson ($Report | ConvertTo-Json -Depth 8)
[System.IO.File]::WriteAllText($ReportPath, ($ReportJson + "`n"), $Utf8NoBom)

Write-Output "Asset size report"
Write-Output "Total assets: $(Format-Bytes $TotalBytes)"
Write-Output "Production assets: $(Format-Bytes $ProductionBytes)"
Write-Output "First-screen assets: $(Format-Bytes $FirstScreenBytes)"
Write-Output "Report JSON: assets/asset-size-report.json"

Write-Output ""
Write-Output "Folder sizes:"
$FolderSizes | ForEach-Object {
  Write-Output "- $($_.folder): $($_.size) ($($_.files) files)"
}

Write-Output ""
Write-Output "Largest files:"
$LargestFiles | ForEach-Object {
  Write-Output "- $($_.size) $($_.path)"
}

if ($Warnings.Count -gt 0) {
  Write-Output ""
  Write-Output "Warnings:"
  $Warnings | ForEach-Object { Write-Output "- $_" }
}
