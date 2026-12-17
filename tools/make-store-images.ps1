# Renders Chrome Web Store images into docs/store/ (24-bit PNG, no alpha).
# Usage: powershell -ExecutionPolicy Bypass -File tools/make-store-images.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'docs\store'
New-Item -ItemType Directory -Force $out | Out-Null
$iconPath = Join-Path $root 'icons\icon128.png'

$EN_LINE = "I never said I'd stay here forever."
$VI_LINE = "Tôi chưa từng nói sẽ ở đây mãi mãi."
$YELLOW = [System.Drawing.Color]::FromArgb(255, 255, 224, 102)
$NAVY_TOP = [System.Drawing.Color]::FromArgb(255, 44, 62, 120)
$NAVY_BOTTOM = [System.Drawing.Color]::FromArgb(255, 18, 24, 48)

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.InterpolationMode = 'HighQualityBicubic'
  return @($bmp, $g)
}

function New-RoundRect([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Add-Glow($g, [single]$cx, [single]$cy, [single]$r, [System.Drawing.Color]$color) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddEllipse($cx - $r, $cy - $r, $r * 2, $r * 2)
  $brush = New-Object System.Drawing.Drawing2D.PathGradientBrush $path
  $brush.CenterColor = $color
  $brush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, $color.R, $color.G, $color.B))
  $g.FillPath($brush, $path)
}

function Draw-Scene($g, [int]$x, [int]$y, [int]$w, [int]$h) {
  $rect = New-Object System.Drawing.Rectangle $x, $y, $w, $h
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(255, 34, 30, 52)), ([System.Drawing.Color]::FromArgb(255, 10, 12, 22)), 90
  $g.FillRectangle($bg, $rect)
  $g.SetClip($rect)
  Add-Glow $g ($x + $w * 0.22) ($y + $h * 0.35) ($h * 0.55) ([System.Drawing.Color]::FromArgb(150, 255, 150, 70))
  Add-Glow $g ($x + $w * 0.70) ($y + $h * 0.30) ($h * 0.45) ([System.Drawing.Color]::FromArgb(120, 90, 130, 255))
  Add-Glow $g ($x + $w * 0.50) ($y + $h * 0.75) ($h * 0.50) ([System.Drawing.Color]::FromArgb(90, 255, 90, 120))
  Add-Glow $g ($x + $w * 0.85) ($y + $h * 0.70) ($h * 0.25) ([System.Drawing.Color]::FromArgb(110, 255, 210, 120))
  Add-Glow $g ($x + $w * 0.10) ($y + $h * 0.80) ($h * 0.20) ([System.Drawing.Color]::FromArgb(100, 120, 220, 255))
  $g.ResetClip()
}

function Draw-ShadowText($g, [string]$text, $font, [System.Drawing.Color]$color, [single]$cx, [single]$y) {
  $size = $g.MeasureString($text, $font)
  $x = $cx - $size.Width / 2
  $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(150, 0, 0, 0))
  foreach ($o in @(@(2, 2), @(-1, 2), @(2, -1), @(0, 3))) { $g.DrawString($text, $font, $shadow, $x + $o[0], $y + $o[1]) }
  $g.DrawString($text, $font, (New-Object System.Drawing.SolidBrush $color), $x, $y)
  return $size.Height
}

function Draw-Subtitles($g, [single]$cx, [single]$bottom, [single]$scale, [bool]$viAbove) {
  $enFont = New-Object System.Drawing.Font 'Segoe UI Semibold', (30 * $scale), ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $viFont = New-Object System.Drawing.Font 'Segoe UI Semibold', (27 * $scale), ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $lineGap = 44 * $scale
  $first = if ($viAbove) { @($VI_LINE, $viFont, $YELLOW) } else { @($EN_LINE, $enFont, [System.Drawing.Color]::White) }
  $second = if ($viAbove) { @($EN_LINE, $enFont, [System.Drawing.Color]::White) } else { @($VI_LINE, $viFont, $YELLOW) }
  Draw-ShadowText $g $first[0] $first[1] $first[2] $cx ($bottom - $lineGap * 2) | Out-Null
  Draw-ShadowText $g $second[0] $second[1] $second[2] $cx ($bottom - $lineGap) | Out-Null
}

function Draw-Headline($g, [string]$title, [string]$sub, [int]$w) {
  $band = New-Object System.Drawing.Rectangle 0, 0, $w, 110
  $g.FillRectangle((New-Object System.Drawing.Drawing2D.LinearGradientBrush $band, $NAVY_TOP, $NAVY_BOTTOM, 0), $band)
  $tf = New-Object System.Drawing.Font 'Segoe UI Semibold', 34, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.Font 'Segoe UI', 19, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString($title, $tf, [System.Drawing.Brushes]::White, 48, 18)
  $g.DrawString($sub, $sf, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 200, 210, 235))), 50, 66)
}

function Draw-Popup($g, [single]$x, [single]$y) {
  $w = 330; $h = 300
  $shadowPath = New-RoundRect ($x + 4) ($y + 8) $w $h 14
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(110, 0, 0, 0))), $shadowPath)
  $g.FillPath([System.Drawing.Brushes]::White, (New-RoundRect $x $y $w $h 14))
  $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 34, 34, 34))
  $muted = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 102, 102, 102))
  $border = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 200, 200, 200)), 1
  $h1 = New-Object System.Drawing.Font 'Segoe UI Semibold', 18, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $body = New-Object System.Drawing.Font 'Segoe UI', 15, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $small = New-Object System.Drawing.Font 'Segoe UI', 14, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString('Bilingual Subtitles EN + VI', $h1, $ink, $x + 18, $y + 16)

  $rowY = $y + 62
  $g.DrawString('Enabled', $body, $ink, $x + 18, $rowY)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 26, 115, 232))), (New-RoundRect ($x + $w - 40) ($rowY + 1) 20 20 4))
  $check = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 2.5
  $g.DrawLines($check, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF ($x + $w - 35), ($rowY + 11)), (New-Object System.Drawing.PointF ($x + $w - 31), ($rowY + 16)), (New-Object System.Drawing.PointF ($x + $w - 24), ($rowY + 6))))

  $rows = @(@('Vietnamese source', 'Machine (Chrome)'), @('Vietnamese position', 'Below English'))
  foreach ($r in $rows) {
    $rowY += 44
    $g.DrawString($r[0], $body, $ink, $x + 18, $rowY)
    $g.DrawRectangle($border, $x + 166, $rowY - 4, 148, 28)
    $g.DrawString($r[1], $small, $ink, $x + 171, $rowY + 1)
    $arrow = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF ($x + 298), ($rowY + 7)),
      (New-Object System.Drawing.PointF ($x + 308), ($rowY + 7)),
      (New-Object System.Drawing.PointF ($x + 303), ($rowY + 13)))
    $g.FillPolygon($muted, $arrow)
  }

  $rowY += 44
  $g.DrawString('Font size', $body, $ink, $x + 18, $rowY)
  $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 26, 115, 232))), $x + 176, $rowY + 10, 90, 4)
  $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 210, 210, 210))), $x + 266, $rowY + 10, 46, 4)
  $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 26, 115, 232))), $x + 259, $rowY + 4, 16, 16)

  $rowY += 44
  $g.DrawString('Text color', $body, $ink, $x + 18, $rowY)
  $g.FillRectangle((New-Object System.Drawing.SolidBrush $YELLOW), $x + 176, $rowY - 2, 48, 24)
  $g.DrawRectangle($border, $x + 176, $rowY - 2, 48, 24)
}

function Draw-Icon($g, [single]$x, [single]$y, [single]$size) {
  $icon = [System.Drawing.Image]::FromFile($iconPath)
  $g.DrawImage($icon, $x, $y, $size, $size)
  $icon.Dispose()
}

function Save($bmp, $g, [string]$name) {
  $path = Join-Path $out $name
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output $path
}

# Screenshot 1: subtitles below
$c = New-Canvas 1280 800; $bmp = $c[0]; $g = $c[1]
Draw-Scene $g 0 110 1280 690
Draw-Headline $g 'English + Vietnamese subtitles, together' 'Never miss a line: the Vietnamese translation appears with every English subtitle.' 1280
Draw-Subtitles $g 640 760 1.25 $false
Save $bmp $g 'screenshot-1-1280x800.png'

# Screenshot 2: settings popup, Vietnamese above
$c = New-Canvas 1280 800; $bmp = $c[0]; $g = $c[1]
Draw-Scene $g 0 110 1280 690
Draw-Headline $g 'Your subtitles, your way' 'On-device translation or official Vietnamese subtitles. Above or below, any size and colour.' 1280
Draw-Popup $g 902 140
Draw-Subtitles $g 640 760 1.25 $true
Save $bmp $g 'screenshot-2-1280x800.png'

# Small promo tile 440x280
$c = New-Canvas 440 280; $bmp = $c[0]; $g = $c[1]
$r = New-Object System.Drawing.Rectangle 0, 0, 440, 280
$g.FillRectangle((New-Object System.Drawing.Drawing2D.LinearGradientBrush $r, $NAVY_TOP, $NAVY_BOTTOM, 90), $r)
Draw-Icon $g 28 36 84
$g.DrawString('Bilingual Subs', (New-Object System.Drawing.Font 'Segoe UI Semibold', 32, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)), [System.Drawing.Brushes]::White, 124, 44)
$g.DrawString('EN + VI subtitles together', (New-Object System.Drawing.Font 'Segoe UI', 19, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)), (New-Object System.Drawing.SolidBrush $YELLOW), 127, 88)
Draw-Subtitles $g 220 262 0.62 $false
Save $bmp $g 'promo-small-440x280.png'

# Marquee 1400x560
$c = New-Canvas 1400 560; $bmp = $c[0]; $g = $c[1]
Draw-Scene $g 0 0 1400 560
$panel = New-Object System.Drawing.Rectangle 0, 0, 620, 560
$g.FillRectangle((New-Object System.Drawing.Drawing2D.LinearGradientBrush $panel, $NAVY_TOP, $NAVY_BOTTOM, 90), $panel)
Draw-Icon $g 70 120 120
$g.DrawString('Bilingual Subs', (New-Object System.Drawing.Font 'Segoe UI Semibold', 58, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)), [System.Drawing.Brushes]::White, 62, 262)
$g.DrawString('English + Vietnamese subtitles,', (New-Object System.Drawing.Font 'Segoe UI', 28, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)), (New-Object System.Drawing.SolidBrush $YELLOW), 68, 350)
$g.DrawString('side by side.', (New-Object System.Drawing.Font 'Segoe UI', 28, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)), (New-Object System.Drawing.SolidBrush $YELLOW), 68, 390)
Draw-Subtitles $g 1010 500 1.0 $false
Save $bmp $g 'marquee-1400x560.png'
