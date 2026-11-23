# 下载 TCU 第四至第九章的卡牌正面并重建卡图清单。
# 用法：pwsh -File tools/download-tcu-card-images.ps1
# 已存在且大于 1KB 的卡图会跳过；失败项会列出，重跑即可补齐。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cardsFile = Join-Path $root 'js/games/arkham-official-tcu-cards.js'
$outDir = Join-Path $root 'assets/arkham/cards'
$manifest = Join-Path $outDir 'manifest.js'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$text = Get-Content -LiteralPath $cardsFile -Raw
$ids = [regex]::Matches($text, '(?m)^\s*"([0-9]{5}[a-z]?)":\s*\{') |
  ForEach-Object { $_.Groups[1].Value } |
  Where-Object { [System.StringComparer]::Ordinal.Compare($_, '05197') -ge 0 -and [System.StringComparer]::Ordinal.Compare($_, '05346') -le 0 } |
  Sort-Object -Unique
Write-Host "targets=$($ids.Count)"

$results = $ids | ForEach-Object -Parallel {
  $id = $_
  $dest = Join-Path $using:outDir "$id.png"
  if ((Test-Path -LiteralPath $dest) -and (Get-Item -LiteralPath $dest).Length -gt 1000) { return "skip $id" }
  try {
    Invoke-WebRequest -Uri "https://arkhamdb.com/bundles/cards/$id.png" -OutFile "$dest.tmp" -TimeoutSec 25 -ErrorAction Stop
    if ((Get-Item -LiteralPath "$dest.tmp").Length -gt 1000) {
      Move-Item -LiteralPath "$dest.tmp" -Destination $dest -Force
      "ok $id"
    } else {
      Remove-Item -LiteralPath "$dest.tmp" -Force
      "small $id"
    }
  } catch {
    if (Test-Path -LiteralPath "$dest.tmp") { Remove-Item -LiteralPath "$dest.tmp" -Force }
    "fail $id"
  }
} -ThrottleLimit 4

$results | Group-Object { $_.Split(' ')[0] } | ForEach-Object { Write-Host "$($_.Name)=$($_.Count)" }
$results | Where-Object { $_ -like 'fail*' -or $_ -like 'small*' } | ForEach-Object { Write-Host $_ }

$files = Get-ChildItem -LiteralPath $outDir -Filter '*.png' |
  Where-Object { $_.Name -match '^[0-9a-z]+\.png$' } |
  Sort-Object Name |
  ForEach-Object { $_.Name }
$json = $files | ConvertTo-Json -Compress
[IO.File]::WriteAllText($manifest, "/* 由 tools/download-tcu-card-images.ps1 生成 */`nwindow.ArkhamCardImages = $json;`n", [Text.UTF8Encoding]::new($false))
Write-Host "manifest=$($files.Count)"
