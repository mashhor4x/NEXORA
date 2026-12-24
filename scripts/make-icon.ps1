param(
  [string]$OutDir = (Join-Path $PSScriptRoot '..\build')
)

Add-Type -AssemblyName System.Drawing

$OutDir = [System.IO.Path]::GetFullPath($OutDir)
$PartsDir = Join-Path $OutDir 'icon-parts'
$AssetsDir = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets'))
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
New-Item -ItemType Directory -Force -Path $PartsDir | Out-Null
New-Item -ItemType Directory -Force -Path $AssetsDir | Out-Null

# Pick an installed heavy font for the "N" mark
$installed = @()
try {
  $fc = New-Object System.Drawing.Text.InstalledFontCollection
  $installed = $fc.Families | ForEach-Object { $_.Name }
} catch {}
$familyName = 'Arial Black'
if ($installed -notcontains $familyName) {
  if ($installed -contains 'Segoe UI Black') { $familyName = 'Segoe UI Black' }
  elseif ($installed -contains 'Segoe UI') { $familyName = 'Segoe UI' }
  else { $familyName = 'Arial' }
}

function New-NexoraBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)

  $pad = [single]($size * 0.045)
  $w = [single]($size - 2 * $pad)
  $r = [single]($size * 0.235)

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = [single]($r * 2)
  $path.AddArc($pad, $pad, $d, $d, 180, 90)
  $path.AddArc([single]($pad + $w - $d), $pad, $d, $d, 270, 90)
  $path.AddArc([single]($pad + $w - $d), [single]($pad + $w - $d), $d, $d, 0, 90)
  $path.AddArc($pad, [single]($pad + $w - $d), $d, $d, 90, 90)
  $path.CloseFigure()

  $rect = New-Object System.Drawing.RectangleF(0, 0, [single]$size, [single]$size)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(255, 255, 74, 88), [System.Drawing.Color]::FromArgb(255, 190, 13, 29), [single]55)
  $g.FillPath($brush, $path)

  # soft highlight on the top of the badge
  $g.SetClip($path)
  $hl = New-Object System.Drawing.Drawing2D.GraphicsPath
  $hl.AddEllipse([single](-$size * 0.35), [single](-$size * 0.80), [single]($size * 1.70), [single]($size * 1.28))
  $hlBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, 255, 255, 255))
  $g.FillPath($hlBrush, $hl)
  $g.ResetClip()

  # bold white "N"
  $font = New-Object System.Drawing.Font($familyName, [single]($size * 0.47), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $sf.FormatFlags = [System.Drawing.StringFormatFlags]::NoClip
  $textRect = New-Object System.Drawing.RectangleF(0, [single]($size * 0.015), [single]$size, [single]$size)
  $g.DrawString('N', $font, $white, $textRect, $sf)

  $g.Dispose()
  return $bmp
}

$sizes = @(256, 128, 64, 48, 32, 16)
foreach ($s in $sizes) {
  $bmp = New-NexoraBitmap $s
  $bmp.Save((Join-Path $PartsDir ("icon-{0}.png" -f $s)), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# Main PNG icon (512px) used by electron-builder conversion, BrowserWindow and docs
$big = New-NexoraBitmap 512
$big.Save((Join-Path $OutDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$big.Save((Join-Path $AssetsDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$big.Dispose()

Write-Host "Icons generated in $OutDir and $AssetsDir"
