param([string]$OutDir)
Add-Type -AssemblyName System.Drawing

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

New-Item -ItemType Directory -Force $OutDir | Out-Null

foreach ($size in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $s = $size / 128.0

  $bgRect = New-Object System.Drawing.RectangleF 0, 0, $size, $size
  $bg = New-RoundRect (4*$s) (4*$s) (120*$s) (120*$s) (26*$s)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $bgRect, ([System.Drawing.Color]::FromArgb(255, 44, 62, 120)), ([System.Drawing.Color]::FromArgb(255, 18, 24, 48)), 90
  $g.FillPath($brush, $bg)

  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 245, 247, 250))
  $yellow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 255, 214, 74))

  if ($size -le 16) {
    $g.FillPath($white, (New-RoundRect (2*$s*8) (50*$s) (96*$s) (16*$s) (8*$s)))
    $g.FillPath($yellow, (New-RoundRect (28*$s) (78*$s) (72*$s) (16*$s) (8*$s)))
  } else {
    $tri = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF (54*$s), (22*$s)),
      (New-Object System.Drawing.PointF (54*$s), (58*$s)),
      (New-Object System.Drawing.PointF (82*$s), (40*$s)))
    $g.FillPolygon($white, $tri)
    $g.FillPath($white, (New-RoundRect (20*$s) (70*$s) (88*$s) (15*$s) (7.5*$s)))
    $g.FillPath($yellow, (New-RoundRect (30*$s) (93*$s) (68*$s) (15*$s) (7.5*$s)))
  }

  $path = Join-Path $OutDir "icon$size.png"
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output $path
}
