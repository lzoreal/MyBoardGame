# 下载 Return to the Dunwich Legacy 51001-51072 的卡牌正面/背面并重建卡图清单。
# 卡牌清单来自 content/arkham/official-cards-all.json；背面按 doubleSided 追加 b。
# 用法：pwsh -File tools/download-rtdwl-card-images.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root 'assets/arkham/cards'
$cardsFile = Join-Path $root 'content/arkham/official-cards-all.json'
$manifest = Join-Path $outDir 'manifest.js'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$cards = (Get-Content -LiteralPath $cardsFile -Raw | ConvertFrom-Json).cards
$names = @()
foreach ($card in $cards) {
  if ($card.id -notmatch '^510(0[1-9]|[1-6][0-9]|7[0-2])b?$') { continue }
  $names += "$($card.id).png"
  if ($card.doubleSided) { $names += "$($card.id)b.png" }
}
$names = $names | Sort-Object -Unique
# 51015 的幕/议程使用 90013/90012，一并补齐正背面。
$names += @('90012.png', '90012b.png', '90013.png', '90013b.png')
$names = $names | Sort-Object -Unique
Write-Host "targets=$($names.Count)"

$ok = 0; $fail = @()
foreach ($name in $names) {
  $dest = Join-Path $outDir $name
  if ((Test-Path -LiteralPath $dest) -and (Get-Item -LiteralPath $dest).Length -gt 1000) { $ok++; continue }
  curl.exe -sS -L --retry 3 --retry-delay 1 -o $dest "https://arkhamdb.com/bundles/cards/$name"
  if ((Test-Path -LiteralPath $dest) -and (Get-Item -LiteralPath $dest).Length -gt 1000) {
    $ok++
  } else {
    if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Force }
    $fail += $name
  }
}
Write-Host "ok=$ok fail=$($fail.Count)"
$fail | ForEach-Object { Write-Host "fail $_" }

$files = Get-ChildItem -LiteralPath $outDir -Filter '*.png' |
  Where-Object { $_.Name -match '^[0-9a-z]+\.png$' } |
  Sort-Object Name |
  ForEach-Object { $_.Name }
$json = $files | ConvertTo-Json -Compress
[IO.File]::WriteAllText($manifest, "/* 由 tools/download-tde-card-images.ps1 / download-rtdwl-card-images.ps1 生成 */`nwindow.ArkhamCardImages = $json;`n", [Text.UTF8Encoding]::new($false))
Write-Host "manifest=$($files.Count)"
