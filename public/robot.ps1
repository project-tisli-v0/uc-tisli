# 3D TISLI foto programi. Siteden siradaki urunu alir, Antigravity (Gemini Pro uyeligi) ile fotografini yapar, panele birakir.
param([string]$Anahtar)
$Site = 'https://3d.tisli.com.tr'
$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
# Ucretli anahtar kullanilmasin, yalnizca uyelik hakki kullanilsin
$env:GEMINI_API_KEY = $null; $env:GOOGLE_API_KEY = $null

function Yaz($m, $r = 'Gray') { Write-Host $m -ForegroundColor $r }
function Sor($yol, $dosya) {
  $p = @{ Uri = "$Site/api/robot/$yol"; Method = 'Post'; Headers = @{ 'x-robot' = $Anahtar }; TimeoutSec = 120; UseBasicParsing = $true }
  if ($dosya) { $p.InFile = $dosya; $p.ContentType = 'image/jpeg' } else { $p.Body = '{}'; $p.ContentType = 'application/json' }
  Invoke-RestMethod @p
}
function JpegYap($kaynak, $hedef) {
  Add-Type -AssemblyName System.Drawing
  $b = [IO.File]::ReadAllBytes($kaynak); $ms = New-Object IO.MemoryStream(, $b); $i = [Drawing.Image]::FromStream($ms)
  try {
    # Instagram en cok 4:5 dikey kabul eder; tasani ortadan kirpar
    $w = $i.Width; $h = $i.Height; $kh = [Math]::Min($h, [Math]::Floor($w / 0.8)); $kw = [Math]::Min($w, [Math]::Floor($kh * 1.9)); $o = [Math]::Min(1, 1440 / $kw)
    $yw = [int][Math]::Round($kw * $o); $yh = [int][Math]::Min([Math]::Round($kh * $o), [Math]::Floor($yw / 0.8)); $c = New-Object Drawing.Bitmap($yw, $yh); $g = [Drawing.Graphics]::FromImage($c)
    try {
      $g.InterpolationMode = 'HighQualityBicubic'
      $nere = New-Object Drawing.Rectangle(0, 0, $yw, $yh); $nereden = New-Object Drawing.Rectangle([int](($w - $kw) / 2), [int](($h - $kh) / 2), [int]$kw, [int]$kh)
      $g.DrawImage($i, $nere, $nereden, [Drawing.GraphicsUnit]::Pixel)
      $kod = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
      $ayar = New-Object Drawing.Imaging.EncoderParameters(1); $ayar.Param[0] = New-Object Drawing.Imaging.EncoderParameter([Drawing.Imaging.Encoder]::Quality, [long]92)
      $c.Save($hedef, $kod, $ayar)
    } finally { $g.Dispose(); $c.Dispose() }
  } finally { $i.Dispose(); $ms.Dispose() }
}

$Ev = Join-Path $env:LOCALAPPDATA '3dtisli'; $AnahtarYolu = Join-Path $Ev 'anahtar.txt'; $KlasorYolu = Join-Path $Ev 'klasor.txt'
New-Item -ItemType Directory -Force -Path $Ev | Out-Null
if ($Anahtar) { Set-Content -Path $AnahtarYolu -Value $Anahtar -Encoding Ascii } elseif (Test-Path $AnahtarYolu) { $Anahtar = (Get-Content $AnahtarYolu -TotalCount 1).Trim() }
if (-not $Anahtar) { Yaz 'Anahtar yok. Paneldeki "Ilk kurulum komutunu kopyala" dugmesini kullan.' 'Yellow'; return }

$Agy = (Get-Command agy -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $Agy) { $Agy = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe' }
if (-not (Test-Path $Agy)) { Yaz 'Antigravity (agy) bulunamadi.' 'Yellow'; return }

# Antigravity izin verilmis bir klasorde calisir: komutun calistirildigi klasor
$Klasor = (Get-Location).ProviderPath
if ($Klasor -eq $env:USERPROFILE -or $Klasor -like "$env:WINDIR*") {
  if (Test-Path $KlasorYolu) { $Klasor = (Get-Content $KlasorYolu -TotalCount 1 -Encoding UTF8).Trim() } else { Yaz 'Once foto-deneme klasorunu acip orada sag tikla, "Terminalde ac" de, komutu orada calistir.' 'Yellow'; return }
}
Set-Content -Path $KlasorYolu -Value $Klasor -Encoding UTF8
Push-Location $Klasor
$Gorev = Join-Path $Klasor 'robot-gorev.txt'; $Sonuc = Join-Path $Klasor 'robot-sonuc.jpg'; $Yukle = Join-Path $Ev 'yukle.jpg'
function Temizle { Get-ChildItem -Path $Klasor -Filter 'robot-*' -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue }

$is = $null; $tamam = 0; $ust = 0
try {
  while ($true) {
    $is = Sor 'is'
    if ($is.bitti) { break }
    Yaz ''; Yaz ("{0} icin: {1}  (sonra {2} gun daha)" -f $is.gun, $is.ad, $is.kalan) 'Cyan'
    Temizle
    $uzanti = [IO.Path]::GetExtension([string]$is.resim); $Urun = Join-Path $Klasor "robot-urun$uzanti"
    Invoke-WebRequest -Uri "$Site$($is.resim)" -OutFile $Urun -UseBasicParsing
    $oldu = $false; $metin = [string]$is.gorev
    for ($d = 1; $d -le 2 -and -not $oldu; $d++) {
      [IO.File]::WriteAllText($Gorev, $metin, (New-Object Text.UTF8Encoding($false)))
      if (Test-Path $Sonuc) { Remove-Item $Sonuc -Force }
      Yaz '  Fotograf yapiliyor, 1-3 dakika surebilir...'
      $bas = (Get-Date).AddSeconds(-2); $ErrorActionPreference = 'Continue'
      & $Agy -p 'Read the file robot-gorev.txt in the current folder and do exactly what it says.' --mode auto --print-timeout 8m | Out-File (Join-Path $Ev 'son.txt') -Encoding UTF8
      $ErrorActionPreference = 'Stop'
      $cikan = Get-ChildItem -Path $Klasor -File | Where-Object { $_.Name -like 'robot-sonuc*' -and $_.Extension -match '^\.(jpe?g|png)$' -and $_.LastWriteTime -ge $bas } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if (-not $cikan) { Yaz '  Resim cikmadi.' 'Yellow'; continue }
      JpegYap $cikan.FullName $Yukle
      $c = Sor ("foto?id={0}&son={1}" -f $is.id, [int]($d -eq 2)) $Yukle
      if ($c.tekrar) { Yaz ("  Urun farkli cikti ({0}), bir kez daha deneniyor." -f $c.kusur) 'Yellow'; $metin += "`n`nThe previous try was rejected: the product did not match the reference. Be stricter about its exact shape." }
      else { $oldu = $true; $tamam++; if ($c.supheli) { Yaz '  Yuklendi ama urun farkli cikmis olabilir, panelden bak.' 'Yellow' } else { Yaz '  Panele yuklendi.' 'Green' } }
    }
    if ($oldu) { $ust = 0; $is = $null } else {
      Sor "birak?id=$($is.id)" | Out-Null; $is = $null; $ust++
      Yaz "  Antigravity'nin cevabi:" 'Yellow'; Get-Content (Join-Path $Ev 'son.txt') -Tail 12 -Encoding UTF8 -ErrorAction SilentlyContinue | ForEach-Object { Yaz "  $_" }
      Yaz 'Durdum. Hakkin dolmus olabilir ya da izin istemis olabilir. Bu ekranin goruntusunu Claude''a at.' 'Yellow'; break
    }
  }
  if ($tamam) { Yaz ''; Yaz "$tamam fotograf hazir. Panelde Paylasim bolumune bak." 'Green' } elseif (-not $ust) { Yaz 'Yapilacak fotograf yok, hafta dolu.' 'Green' }
} catch {
  $kod = 0; try { $kod = [int]$_.Exception.Response.StatusCode } catch { }
  if ($is -and $is.id) { try { Sor "birak?id=$($is.id)" | Out-Null } catch { } }
  if ($kod -eq 401) { Yaz 'Anahtar gecersiz. Panelden yeni kurulum komutu al.' 'Yellow' }
  elseif ($kod -eq 400) { Yaz 'Yayinda, resmi olan urun yok. Once panelden urun yayinla.' 'Yellow' }
  else { Yaz "Hata: $($_.Exception.Message)" 'Yellow' }
} finally { Temizle; Pop-Location }
