$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = (Get-Location).Path
$AssetRoot = Join-Path $Root "assets"

$Dirs = @(
  "png\eggs", "png\children", "png\adults",
  "spritesheets\eggs", "spritesheets\children", "spritesheets\adults",
  "backgrounds", "ui\icons", "ui\buttons", "ui\panels", "style"
)
foreach ($Dir in $Dirs) {
  New-Item -ItemType Directory -Force -Path (Join-Path $AssetRoot $Dir) | Out-Null
}

function C($Hex) {
  $h = $Hex.TrimStart("#")
  return [System.Drawing.Color]::FromArgb(
    [Convert]::ToInt32($h.Substring(0, 2), 16),
    [Convert]::ToInt32($h.Substring(2, 2), 16),
    [Convert]::ToInt32($h.Substring(4, 2), 16)
  )
}

function CA($Alpha, $Hex) {
  $base = C $Hex
  return [System.Drawing.Color]::FromArgb($Alpha, $base.R, $base.G, $base.B)
}

function Pen($Color, $Width) {
  return New-Object System.Drawing.Pen -ArgumentList @($Color, [float]$Width)
}

function New-Bmp($W, $H) {
  $bmp = New-Object System.Drawing.Bitmap $W, $H, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bmp.SetResolution(144, 144)
  return $bmp
}

function New-G($Bmp) {
  $g = [System.Drawing.Graphics]::FromImage($Bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  return $g
}

function Save-Png($Bmp, $Relative) {
  $path = Join-Path $AssetRoot $Relative
  $Bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bmp.Dispose()
}

function Fill-GradientEllipse($G, $Rect, $Color1, $Color2, $Angle = 70) {
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $Rect, $Color1, $Color2, $Angle
  $G.FillEllipse($brush, $Rect)
  $brush.Dispose()
}

function Round-Rect($X, $Y, $W, $H, $R) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $R * 2
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-RoundedBox($G, $X, $Y, $W, $H, $R, $Top, $Bottom, $Stroke = "#6b4a28", $StrokeW = 5) {
  $rect = New-Object System.Drawing.RectangleF $X, $Y, $W, $H
  $path = Round-Rect $X $Y $W $H $R
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, (C $Top), (C $Bottom), 90
  $G.FillPath($brush, $path)
  $brush.Dispose()
  $pen = Pen (C $Stroke) $StrokeW
  $G.DrawPath($pen, $path)
  $pen.Dispose()
  $path.Dispose()
}

function Draw-TextCenter($G, $Text, $FontSize, $X, $Y, $W, $H, $Color = "#ffffff", $Stroke = "#6b4a28") {
  $font = New-Object System.Drawing.Font "Malgun Gothic", $FontSize, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF $X, $Y, $W, $H
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddString($Text, $font.FontFamily, [int][System.Drawing.FontStyle]::Bold, $FontSize, $rect, $sf)
  $pen = Pen (C $Stroke) 7
  $G.DrawPath($pen, $path)
  $brush = New-Object System.Drawing.SolidBrush (C $Color)
  $G.FillPath($brush, $path)
  $brush.Dispose(); $pen.Dispose(); $path.Dispose(); $sf.Dispose(); $font.Dispose()
}

function Draw-SoftShadow($G, $Cx, $Cy, $Rx, $Ry) {
  for ($i = 5; $i -ge 1; $i--) {
    $alpha = 12 * $i
    $brush = New-Object System.Drawing.SolidBrush (CA $alpha "#59472e")
    $G.FillEllipse($brush, $Cx - $Rx - $i * 3, $Cy - $Ry - $i, ($Rx + $i * 3) * 2, ($Ry + $i) * 2)
    $brush.Dispose()
  }
}

function Draw-Leaf($G, $Cx, $Cy, $S, $Theme, $Angle = 0) {
  $state = $G.Save()
  $G.TranslateTransform($Cx, $Cy)
  $G.RotateTransform($Angle)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddBezier(0, -$S, $S * 1.08, -$S * .55, $S * .95, $S * .72, 0, $S)
  $path.AddBezier(0, $S, -$S * .95, $S * .62, -$S * 1.08, -$S * .55, 0, -$S)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.RectangleF (-$S), (-$S), ($S*2), ($S*2)), (C $Theme.light), (C $Theme.dark), 45
  $G.FillPath($brush, $path)
  $pen = Pen (C "#336329") ([Math]::Max(3, $S * .10))
  $G.DrawPath($pen, $path)
  $vein = Pen (CA 145 "#336329") ([Math]::Max(2, $S * .05))
  $G.DrawLine($vein, 0, -$S * .65, 0, $S * .65)
  $shine = Pen (CA 115 "#ffffff") ([Math]::Max(2, $S * .05))
  $G.DrawArc($shine, -$S * .45, -$S * .58, $S * .65, $S * .7, 200, 70)
  $brush.Dispose(); $pen.Dispose(); $vein.Dispose(); $shine.Dispose(); $path.Dispose()
  $G.Restore($state)
}

function Draw-Eye($G, $Cx, $Cy, $S, $Sleepy = $false) {
  if ($Sleepy) {
    $pen = Pen (C "#3b2b2a") ([Math]::Max(4, $S * .18))
    $G.DrawArc($pen, $Cx - $S, $Cy - $S * .3, $S * 2, $S, 15, 150)
    $pen.Dispose()
    return
  }
  Fill-GradientEllipse $G (New-Object System.Drawing.RectangleF ($Cx - $S), ($Cy - $S * 1.25), ($S * 2), ($S * 2.5)) (C "#16341d") (C "#0d1d12") 90
  $brush = New-Object System.Drawing.SolidBrush (C "#ffffff")
  $G.FillEllipse($brush, $Cx - $S * .42, $Cy - $S * .84, $S * .54, $S * .54)
  $G.FillEllipse($brush, $Cx + $S * .18, $Cy - $S * .35, $S * .28, $S * .28)
  $brush.Dispose()
}

function Draw-Mouth($G, $Cx, $Cy, $S, $Mood) {
  $pen = Pen (C "#5b2723") ([Math]::Max(3, $S * .13))
  if ($Mood -eq "sad") {
    $G.DrawArc($pen, $Cx - $S * .65, $Cy, $S * 1.3, $S, 205, 130)
  } elseif ($Mood -eq "sleep") {
    $G.DrawArc($pen, $Cx - $S * .5, $Cy - $S * .1, $S, $S * .55, 20, 140)
  } else {
    $G.DrawArc($pen, $Cx - $S * .65, $Cy - $S * .55, $S * 1.3, $S * 1.3, 20, 140)
    $brush = New-Object System.Drawing.SolidBrush (C "#ff735c")
    $G.FillPie($brush, $Cx - $S * .45, $Cy - $S * .15, $S * .9, $S * .9, 0, 180)
    $brush.Dispose()
  }
  $pen.Dispose()
}

function Draw-ThemeMotif($G, $Theme, $Cx, $Cy, $S) {
  switch ($Theme.id) {
    "leaf" { Draw-Leaf $G $Cx $Cy $S $Theme -20 }
    "spark" {
      $brush = New-Object System.Drawing.SolidBrush (C "#fff06a")
      $pts = @(
        [System.Drawing.PointF]::new($Cx, $Cy-$S),
        [System.Drawing.PointF]::new($Cx+$S*.22, $Cy-$S*.22),
        [System.Drawing.PointF]::new($Cx+$S, $Cy),
        [System.Drawing.PointF]::new($Cx+$S*.22, $Cy+$S*.22),
        [System.Drawing.PointF]::new($Cx, $Cy+$S),
        [System.Drawing.PointF]::new($Cx-$S*.22, $Cy+$S*.22),
        [System.Drawing.PointF]::new($Cx-$S, $Cy),
        [System.Drawing.PointF]::new($Cx-$S*.22, $Cy-$S*.22)
      )
      $G.FillPolygon($brush, $pts)
      $brush.Dispose()
    }
    "drop" {
      Fill-GradientEllipse $G (New-Object System.Drawing.RectangleF ($Cx-$S*.75), ($Cy-$S*.4), ($S*1.5), ($S*1.1)) (C "#d7fbff") (C "#4dc3ff") 60
    }
    "flame" {
      $path = New-Object System.Drawing.Drawing2D.GraphicsPath
      $path.AddBezier($Cx, $Cy-$S, $Cx+$S*.9, $Cy-$S*.05, $Cx+$S*.3, $Cy+$S, $Cx, $Cy+$S)
      $path.AddBezier($Cx, $Cy+$S, $Cx-$S*.55, $Cy+$S*.45, $Cx-$S*.75, $Cy-$S*.15, $Cx, $Cy-$S)
      $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.RectangleF ($Cx-$S), ($Cy-$S), ($S*2), ($S*2)), (C "#ffef5a"), (C "#ff5a24"), 90
      $G.FillPath($brush, $path)
      $brush.Dispose(); $path.Dispose()
    }
    "cloud" {
      $b = New-Object System.Drawing.SolidBrush (C "#ffffff")
      $G.FillEllipse($b, $Cx-$S, $Cy-$S*.4, $S*.9, $S*.8)
      $G.FillEllipse($b, $Cx-$S*.45, $Cy-$S*.75, $S*1.1, $S*1.1)
      $G.FillEllipse($b, $Cx+$S*.15, $Cy-$S*.35, $S*.9, $S*.75)
      $b.Dispose()
    }
    "moon" {
      $b = New-Object System.Drawing.SolidBrush (C "#fff083")
      $G.FillPie($b, $Cx-$S, $Cy-$S, $S*2, $S*2, 70, 230)
      $cut = New-Object System.Drawing.SolidBrush (C $Theme.main)
      $G.FillEllipse($cut, $Cx-$S*.15, $Cy-$S*.85, $S*1.35, $S*1.7)
      $b.Dispose(); $cut.Dispose()
    }
    "stone" {
      $b = New-Object System.Drawing.SolidBrush (C "#7c8388")
      $G.FillPolygon($b, @(
        [System.Drawing.PointF]::new($Cx-$S, $Cy-$S*.3),
        [System.Drawing.PointF]::new($Cx-$S*.15, $Cy-$S),
        [System.Drawing.PointF]::new($Cx+$S*.85, $Cy-$S*.25),
        [System.Drawing.PointF]::new($Cx+$S*.55, $Cy+$S*.8),
        [System.Drawing.PointF]::new($Cx-$S*.75, $Cy+$S*.65)
      ))
      $b.Dispose()
    }
    default {
      $b = New-Object System.Drawing.SolidBrush (C "#f34a76")
      $G.FillEllipse($b, $Cx-$S*.72, $Cy-$S*.5, $S*1.44, $S*1.18)
      $leafTheme = @{ light="#bbec66"; dark="#4d9b2c" }
      Draw-Leaf $G ($Cx+$S*.55) ($Cy-$S*.62) ($S*.33) $leafTheme 42
      $b.Dispose()
    }
  }
}

$Themes = @(
  @{ id="leaf"; egg="egg_leaf"; name="Leaf Egg"; main="#97de36"; dark="#34851f"; light="#d9ff62"; accent="#66ba22" },
  @{ id="drop"; egg="egg_drop"; name="Drop Egg"; main="#31bdf5"; dark="#1978c0"; light="#bff6ff"; accent="#64dfff" },
  @{ id="spark"; egg="egg_spark"; name="Spark Egg"; main="#ffd12a"; dark="#b87b0c"; light="#fff68b"; accent="#fff06a" },
  @{ id="flame"; egg="egg_flame"; name="Flame Egg"; main="#ff6a22"; dark="#b62816"; light="#ffc04a"; accent="#ffe14a" },
  @{ id="cloud"; egg="egg_cloud"; name="Cloud Egg"; main="#f6fbff"; dark="#8ba7bd"; light="#ffffff"; accent="#d8efff" },
  @{ id="moon"; egg="egg_moon"; name="Moon Egg"; main="#a893ff"; dark="#5546a2"; light="#f0e7ff"; accent="#ffe76b" },
  @{ id="stone"; egg="egg_stone"; name="Stone Egg"; main="#9da4a8"; dark="#515b62"; light="#e0e4e6"; accent="#6d7478" },
  @{ id="berry"; egg="egg_berry"; name="Berry Egg"; main="#ff79a9"; dark="#a83767"; light="#ffd1e4"; accent="#8ed63e" }
)

$ChildTypes = @(
  @{ id="care"; mood="happy"; name="Care Child"; extra="flower" },
  @{ id="play"; mood="happy"; name="Play Child"; extra="scarf" },
  @{ id="sleep"; mood="sleep"; name="Sleep Child"; extra="cap" },
  @{ id="mystery"; mood="happy"; name="Mystery Child"; extra="sparkle" }
)

$AdultTypes = @(
  @{ id="balanced"; trait="flower"; label="Balanced" },
  @{ id="lovely"; trait="heart"; label="Lovely" },
  @{ id="wild"; trait="tuft"; label="Wild" },
  @{ id="wise"; trait="glasses"; label="Wise" },
  @{ id="sleepy"; trait="cap"; label="Sleepy" },
  @{ id="gourmet"; trait="chef"; label="Gourmet" },
  @{ id="rare"; trait="wings"; label="Rare" },
  @{ id="neglect"; trait="patch"; label="Neglect" }
)

function Draw-EggArt($G, $Theme, $X, $Y, $Size, $Frame = 0, $Crack = $false) {
  $cx = $X + $Size / 2
  $cy = $Y + $Size / 2 + [Math]::Sin($Frame * .8) * ($Size * .025)
  Draw-SoftShadow $G $cx ($Y + $Size * .86) ($Size * .25) ($Size * .045)
  $w = $Size * .58
  $h = $Size * .7
  $rect = New-Object System.Drawing.RectangleF ($cx - $w/2), ($cy - $h/2), $w, $h
  Fill-GradientEllipse $G $rect (C $Theme.light) (C $Theme.main) 60
  $pen = Pen (C $Theme.dark) ($Size * .025)
  $G.DrawEllipse($pen, $rect)
  $pen.Dispose()
  Draw-ThemeMotif $G $Theme $cx ($cy - $Size * .08) ($Size * .12)
  $shine = New-Object System.Drawing.SolidBrush (CA 150 "#ffffff")
  $G.FillEllipse($shine, $cx - $Size * .18, $cy - $Size * .24, $Size * .11, $Size * .2)
  $G.FillEllipse($shine, $cx + $Size * .12, $cy - $Size * .14, $Size * .08, $Size * .13)
  $shine.Dispose()
  if ($Crack) {
    $crackPen = Pen (C "#fff8c2") ($Size * .018)
    $crackPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $points = @(
      [System.Drawing.PointF]::new($cx - $Size*.15, $cy - $Size*.02),
      [System.Drawing.PointF]::new($cx - $Size*.04, $cy + $Size*.05),
      [System.Drawing.PointF]::new($cx - $Size*.09, $cy + $Size*.15),
      [System.Drawing.PointF]::new($cx + $Size*.05, $cy + $Size*.23)
    )
    $G.DrawLines($crackPen, $points)
    $crackPen.Dispose()
  }
}

function Draw-CreatureArt($G, $Theme, $ChildType, $AdultType, $X, $Y, $Size, $Frame = 0, $Anim = "idle") {
  $isAdult = $null -ne $AdultType
  $bounce = [Math]::Sin($Frame * [Math]::PI / 2) * ($Size * .025)
  if ($Anim -eq "sleep") { $bounce = 0 }
  if ($Anim -eq "happy" -or $Anim -eq "play") { $bounce *= 1.8 }
  $cx = $X + $Size / 2
  $base = $Y + $Size * .82 - $bounce
  $bodyW = if ($isAdult) { $Size * .56 } else { $Size * .50 }
  $bodyH = if ($isAdult) { $Size * .48 } else { $Size * .40 }
  Draw-SoftShadow $G $cx ($Y + $Size * .86) ($Size * .25) ($Size * .045)

  if ($isAdult -and $AdultType.trait -eq "wings") {
    $wingBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.RectangleF ($X+$Size*.07), ($Y+$Size*.34), ($Size*.86), ($Size*.3)), (CA 190 "#ffffff"), (CA 150 "#bcefff"), 45
    $wingPen = Pen (C "#79b8d2") ($Size * .014)
    $G.FillEllipse($wingBrush, $X+$Size*.05, $Y+$Size*.42, $Size*.26, $Size*.22)
    $G.DrawEllipse($wingPen, $X+$Size*.05, $Y+$Size*.42, $Size*.26, $Size*.22)
    $G.FillEllipse($wingBrush, $X+$Size*.69, $Y+$Size*.42, $Size*.26, $Size*.22)
    $G.DrawEllipse($wingPen, $X+$Size*.69, $Y+$Size*.42, $Size*.26, $Size*.22)
    $wingBrush.Dispose(); $wingPen.Dispose()
  }

  if ($Theme.id -eq "leaf") {
    Draw-Leaf $G ($cx - $Size*.21) ($Y+$Size*.34 - $bounce) ($Size*.13) $Theme -36
    Draw-Leaf $G ($cx + $Size*.21) ($Y+$Size*.34 - $bounce) ($Size*.13) $Theme 36
    Draw-Leaf $G $cx ($Y+$Size*.26 - $bounce) ($Size*.11) $Theme 0
  } elseif ($Theme.id -eq "cloud") {
    $cloudBrush = New-Object System.Drawing.SolidBrush (CA 170 "#ffffff")
    $G.FillEllipse($cloudBrush, $cx-$Size*.23, $Y+$Size*.25-$bounce, $Size*.18, $Size*.16)
    $G.FillEllipse($cloudBrush, $cx+$Size*.05, $Y+$Size*.23-$bounce, $Size*.2, $Size*.17)
    $cloudBrush.Dispose()
  } elseif ($Theme.id -eq "flame") {
    Draw-ThemeMotif $G $Theme $cx ($Y+$Size*.24-$bounce) ($Size*.09)
  } else {
    Draw-ThemeMotif $G $Theme $cx ($Y+$Size*.27-$bounce) ($Size*.08)
  }

  $rect = New-Object System.Drawing.RectangleF ($cx - $bodyW/2), ($base - $bodyH), $bodyW, $bodyH
  Fill-GradientEllipse $G $rect (C $Theme.light) (C $Theme.main) 72
  $pen = Pen (C $Theme.dark) ($Size * .022)
  $G.DrawEllipse($pen, $rect)
  $pen.Dispose()

  for ($i=0; $i -lt 14; $i++) {
    $a = (2 * [Math]::PI * $i / 14)
    $px = $cx + [Math]::Cos($a) * $bodyW * .48
    $py = ($base - $bodyH*.46) + [Math]::Sin($a) * $bodyH * .46
    $b = New-Object System.Drawing.SolidBrush (CA 70 $Theme.dark)
    $G.FillEllipse($b, $px - $Size*.018, $py - $Size*.018, $Size*.036, $Size*.036)
    $b.Dispose()
  }

  $sleepy = ($Anim -eq "sleep") -or ($ChildType.mood -eq "sleep" -and $Frame % 4 -eq 3)
  Draw-Eye $G ($cx - $Size*.105) ($base - $bodyH*.58) ($Size*.045) $sleepy
  Draw-Eye $G ($cx + $Size*.105) ($base - $bodyH*.58) ($Size*.045) $sleepy
  $cheek = New-Object System.Drawing.SolidBrush (CA 120 "#ff8f80")
  $G.FillEllipse($cheek, $cx-$Size*.2, $base-$bodyH*.47, $Size*.075, $Size*.045)
  $G.FillEllipse($cheek, $cx+$Size*.13, $base-$bodyH*.47, $Size*.075, $Size*.045)
  $cheek.Dispose()
  $mood = if ($Anim -eq "sad") { "sad" } elseif ($sleepy) { "sleep" } else { "happy" }
  Draw-Mouth $G $cx ($base - $bodyH*.46) ($Size*.052) $mood

  $footBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.RectangleF ($cx-$Size*.18), ($base-$Size*.035), ($Size*.36), ($Size*.08)), (C $Theme.main), (C $Theme.dark), 90
  $footPen = Pen (C $Theme.dark) ($Size*.014)
  $G.FillEllipse($footBrush, $cx-$Size*.18, $base-$Size*.035, $Size*.11, $Size*.07)
  $G.FillEllipse($footBrush, $cx+$Size*.07, $base-$Size*.035, $Size*.11, $Size*.07)
  $G.DrawEllipse($footPen, $cx-$Size*.18, $base-$Size*.035, $Size*.11, $Size*.07)
  $G.DrawEllipse($footPen, $cx+$Size*.07, $base-$Size*.035, $Size*.11, $Size*.07)
  $footBrush.Dispose(); $footPen.Dispose()

  if ($isAdult) {
    switch ($AdultType.trait) {
      "flower" {
        $petal = New-Object System.Drawing.SolidBrush (C "#fff1aa")
        $G.FillEllipse($petal, $cx+$Size*.11, $Y+$Size*.27-$bounce, $Size*.055, $Size*.08)
        $G.FillEllipse($petal, $cx+$Size*.16, $Y+$Size*.31-$bounce, $Size*.08, $Size*.055)
        $G.FillEllipse($petal, $cx+$Size*.105, $Y+$Size*.36-$bounce, $Size*.055, $Size*.08)
        $G.FillEllipse($petal, $cx+$Size*.055, $Y+$Size*.31-$bounce, $Size*.08, $Size*.055)
        $center = New-Object System.Drawing.SolidBrush (C "#ff9d52")
        $G.FillEllipse($center, $cx+$Size*.12, $Y+$Size*.315-$bounce, $Size*.055, $Size*.055)
        $petal.Dispose(); $center.Dispose()
      }
      "heart" {
        $b = New-Object System.Drawing.SolidBrush (C "#ff648e")
        $G.FillEllipse($b, $cx+$Size*.16, $Y+$Size*.24-$bounce, $Size*.06, $Size*.06)
        $G.FillEllipse($b, $cx+$Size*.21, $Y+$Size*.24-$bounce, $Size*.06, $Size*.06)
        $G.FillPolygon($b, @([System.Drawing.PointF]::new($cx+$Size*.16,$Y+$Size*.27-$bounce),[System.Drawing.PointF]::new($cx+$Size*.27,$Y+$Size*.27-$bounce),[System.Drawing.PointF]::new($cx+$Size*.215,$Y+$Size*.36-$bounce)))
        $b.Dispose()
      }
      "tuft" { Draw-ThemeMotif $G $Theme $cx ($Y+$Size*.18-$bounce) ($Size*.105) }
      "glasses" {
        $p = Pen (C "#3d2b2c") ($Size*.014)
        $G.DrawEllipse($p, $cx-$Size*.155, $base-$bodyH*.66, $Size*.1, $Size*.078)
        $G.DrawEllipse($p, $cx+$Size*.055, $base-$bodyH*.66, $Size*.1, $Size*.078)
        $G.DrawLine($p, $cx-$Size*.055, $base-$bodyH*.62, $cx+$Size*.055, $base-$bodyH*.62)
        $p.Dispose()
      }
      "cap" {
        $b = New-Object System.Drawing.SolidBrush (C "#fff4a8")
        $G.FillPie($b, $cx-$Size*.18, $Y+$Size*.2-$bounce, $Size*.36, $Size*.24, 180, 180)
        $b.Dispose()
      }
      "chef" {
        $b = New-Object System.Drawing.SolidBrush (C "#fff7e8")
        $p = Pen (C "#8b6b54") ($Size*.012)
        $G.FillEllipse($b, $cx-$Size*.18, $Y+$Size*.21-$bounce, $Size*.13, $Size*.11)
        $G.FillEllipse($b, $cx-$Size*.07, $Y+$Size*.17-$bounce, $Size*.16, $Size*.14)
        $G.FillEllipse($b, $cx+$Size*.06, $Y+$Size*.21-$bounce, $Size*.13, $Size*.11)
        $G.FillRectangle($b, $cx-$Size*.16, $Y+$Size*.28-$bounce, $Size*.32, $Size*.075)
        $G.DrawRectangle($p, $cx-$Size*.16, $Y+$Size*.28-$bounce, $Size*.32, $Size*.075)
        $b.Dispose(); $p.Dispose()
      }
      "patch" {
        $b = New-Object System.Drawing.SolidBrush (C "#fff0c4")
        $G.FillRectangle($b, $cx+$Size*.17, $base-$bodyH*.67, $Size*.1, $Size*.045)
        $b.Dispose()
      }
    }
  } elseif ($ChildType.extra -eq "scarf") {
    $p = Pen (C "#ff8f3a") ($Size*.025)
    $G.DrawArc($p, $cx-$Size*.18, $base-$bodyH*.48, $Size*.36, $Size*.18, 15, 150)
    $p.Dispose()
  }

  if ($Anim -eq "eat") {
    $b = New-Object System.Drawing.SolidBrush (C "#ff514a")
    $G.FillEllipse($b, $X+$Size*.13, $Y+$Size*.62, $Size*.12, $Size*.1)
    $b.Dispose()
  } elseif ($Anim -eq "wash") {
    $b = New-Object System.Drawing.SolidBrush (CA 165 "#e9fbff")
    $G.FillEllipse($b, $X+$Size*.16, $Y+$Size*.38, $Size*.07, $Size*.07)
    $G.FillEllipse($b, $X+$Size*.72, $Y+$Size*.42, $Size*.08, $Size*.08)
    $G.FillEllipse($b, $X+$Size*.63, $Y+$Size*.28, $Size*.045, $Size*.045)
    $b.Dispose()
  } elseif ($Anim -eq "sleep") {
    $font = New-Object System.Drawing.Font "Arial", ($Size*.08), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $brush = New-Object System.Drawing.SolidBrush (C "#6d72b6")
    $G.DrawString("Z", $font, $brush, $X+$Size*.72, $Y+$Size*.22)
    $G.DrawString("z", $font, $brush, $X+$Size*.79, $Y+$Size*.15)
    $font.Dispose(); $brush.Dispose()
  }
}

function Draw-Icon($G, $Id, $X, $Y, $S) {
  switch ($Id) {
    "feed" {
      $b = New-Object System.Drawing.SolidBrush (C "#f24535")
      $G.FillEllipse($b, $X+$S*.28, $Y+$S*.28, $S*.44, $S*.38)
      $G.FillEllipse($b, $X+$S*.24, $Y+$S*.34, $S*.52, $S*.42)
      $leafTheme = @{ light="#b4f35c"; dark="#4e9e27" }
      Draw-Leaf $G ($X+$S*.66) ($Y+$S*.3) ($S*.13) $leafTheme 42
      $b.Dispose()
    }
    "play" {
      $colors = @("#ff4f3e","#ffe45a","#2cc7ff","#54ce45")
      for ($i=0; $i -lt 4; $i++) {
        $b = New-Object System.Drawing.SolidBrush (C $colors[$i])
        $G.FillPie($b, $X+$S*.2, $Y+$S*.2, $S*.6, $S*.6, $i*90, 90)
        $b.Dispose()
      }
      $p = Pen (C "#684528") ($S*.04)
      $G.DrawEllipse($p, $X+$S*.2, $Y+$S*.2, $S*.6, $S*.6)
      $p.Dispose()
    }
    "wash" {
      $tub = New-Object System.Drawing.SolidBrush (C "#ff9983")
      $G.FillRectangle($tub, $X+$S*.25, $Y+$S*.52, $S*.5, $S*.2)
      $bubble = New-Object System.Drawing.SolidBrush (C "#effdff")
      $G.FillEllipse($bubble, $X+$S*.33, $Y+$S*.35, $S*.18, $S*.18)
      $G.FillEllipse($bubble, $X+$S*.47, $Y+$S*.28, $S*.2, $S*.2)
      $G.FillEllipse($bubble, $X+$S*.62, $Y+$S*.38, $S*.14, $S*.14)
      $tub.Dispose(); $bubble.Dispose()
    }
    "sleep" {
      $b = New-Object System.Drawing.SolidBrush (C "#ffe76b")
      $G.FillPie($b, $X+$S*.28, $Y+$S*.18, $S*.5, $S*.6, 95, 220)
      $cut = New-Object System.Drawing.SolidBrush (C "#3347b5")
      $G.FillEllipse($cut, $X+$S*.45, $Y+$S*.12, $S*.38, $S*.56)
      $b.Dispose(); $cut.Dispose()
    }
    "pet" {
      $b = New-Object System.Drawing.SolidBrush (C "#fff0dc")
      $G.FillPie($b, $X+$S*.2, $Y+$S*.2, $S*.65, $S*.75, 200, 245)
      $b.Dispose()
    }
    "snack" {
      $b = New-Object System.Drawing.SolidBrush (C "#ff7bb4")
      $G.FillEllipse($b, $X+$S*.28, $Y+$S*.35, $S*.45, $S*.28)
      $G.FillPolygon($b, @([System.Drawing.PointF]::new($X+$S*.28,$Y+$S*.49),[System.Drawing.PointF]::new($X+$S*.12,$Y+$S*.35),[System.Drawing.PointF]::new($X+$S*.13,$Y+$S*.65)))
      $G.FillPolygon($b, @([System.Drawing.PointF]::new($X+$S*.73,$Y+$S*.49),[System.Drawing.PointF]::new($X+$S*.88,$Y+$S*.35),[System.Drawing.PointF]::new($X+$S*.87,$Y+$S*.65)))
      $b.Dispose()
    }
    "dex" {
      $b = New-Object System.Drawing.SolidBrush (C "#fff4cc")
      $G.FillRectangle($b, $X+$S*.22, $Y+$S*.24, $S*.56, $S*.56)
      $p = Pen (C "#7c5a30") ($S*.035)
      $G.DrawRectangle($p, $X+$S*.22, $Y+$S*.24, $S*.56, $S*.56)
      $G.DrawLine($p, $X+$S*.5, $Y+$S*.25, $X+$S*.5, $Y+$S*.8)
      $b.Dispose(); $p.Dispose()
    }
    default {
      $p = Pen (C "#ffffff") ($S*.08)
      $G.DrawEllipse($p, $X+$S*.25, $Y+$S*.25, $S*.5, $S*.5)
      $G.DrawLine($p, $X+$S*.5, $Y+$S*.13, $X+$S*.5, $Y+$S*.28)
      $p.Dispose()
    }
  }
}

function Make-Button($Id, $Label, $Top, $Bottom) {
  $bmp = New-Bmp 512 180
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  Draw-RoundedBox $g 14 18 484 138 34 $Top $Bottom "#6b4a28" 7
  Draw-Icon $g $Id 34 34 112
  Draw-TextCenter $g $Label 48 132 28 330 126 "#ffffff" "#6b4a28"
  $g.Dispose()
  Save-Png $bmp "ui\buttons\button_$Id.png"
}

function Make-Icon($Id, $Color) {
  $bmp = New-Bmp 256 256
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  Draw-RoundedBox $g 24 24 208 208 48 "#ffffff" $Color "#6b4a28" 6
  Draw-Icon $g $Id 44 44 168
  $g.Dispose()
  Save-Png $bmp "ui\icons\icon_$Id.png"
}

$BackgroundWidth = 720
$BackgroundHeight = 1280

function Make-Background($Id, $Mode) {
  $DesignWidth = 1080
  $DesignHeight = 1920
  $bmp = New-Bmp $BackgroundWidth $BackgroundHeight
  $g = New-G $bmp
  $g.ScaleTransform(($BackgroundWidth / $DesignWidth), ($BackgroundHeight / $DesignHeight))
  if ($Mode -eq "night") {
    $skyTop="#3f4d88"; $skyBottom="#7674ad"; $wall="#6f5d83"; $floor="#9a6c38"
  } elseif ($Mode -eq "rain") {
    $skyTop="#9fc8dd"; $skyBottom="#d8edf3"; $wall="#eee2bd"; $floor="#c59650"
  } else {
    $skyTop="#9ee8ff"; $skyBottom="#ecffe5"; $wall="#fff0bc"; $floor="#d69b46"
  }
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Rectangle 0,0,1080,1920), (C $skyTop), (C $skyBottom), 90
  $g.FillRectangle($bgBrush, 0, 0, 1080, 1920)
  $bgBrush.Dispose()
  $wallBrush = New-Object System.Drawing.SolidBrush (C $wall)
  $g.FillRectangle($wallBrush, 0, 0, 1080, 1180)
  $wallBrush.Dispose()
  $window = Round-Rect 190 180 690 520 30
  $winBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Rectangle 190,180,690,520), (C $skyTop), (C $skyBottom), 90
  $g.FillPath($winBrush, $window)
  $framePen = Pen (C "#9b6a2d") 18
  $g.DrawPath($framePen, $window)
  $g.DrawLine($framePen, 535, 180, 535, 700)
  $g.DrawLine($framePen, 190, 430, 880, 430)
  $winBrush.Dispose(); $framePen.Dispose(); $window.Dispose()
  $hill = New-Object System.Drawing.SolidBrush (C "#96d862")
  $g.FillEllipse($hill, -120, 525, 520, 220)
  $g.FillEllipse($hill, 260, 515, 610, 230)
  $g.FillEllipse($hill, 690, 550, 430, 180)
  $hill.Dispose()
  for ($i=0; $i -lt 28; $i++) {
    $x = 80 + ($i * 37) % 920
    $y = 560 + ($i * 29) % 270
    $flower = New-Object System.Drawing.SolidBrush (C @("#fff2a8","#ffba72","#ffd7e8")[$i % 3])
    $g.FillEllipse($flower, $x, $y, 18, 18)
    $flower.Dispose()
  }
  $floorBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Rectangle 0,1180,1080,740), (C "#e6b85e"), (C $floor), 90
  $g.FillRectangle($floorBrush, 0, 1180, 1080, 740)
  $floorBrush.Dispose()
  $woodPen = Pen (CA 85 "#8b5b25") 5
  for ($x=0; $x -lt 1080; $x+=120) { $g.DrawLine($woodPen, $x, 1180, $x-60, 1920) }
  for ($y=1250; $y -lt 1920; $y+=120) { $g.DrawLine($woodPen, 0, $y, 1080, $y) }
  $woodPen.Dispose()
  $rugBrush = New-Object System.Drawing.SolidBrush (CA 220 "#fff5c9")
  $g.FillEllipse($rugBrush, 120, 990, 840, 520)
  $rugBrush.Dispose()
  foreach ($plant in @(@(110,780,130),@(910,790,150),@(160,1260,110),@(880,1240,120))) {
    $px=$plant[0]; $py=$plant[1]; $ps=$plant[2]
    $pot = New-Object System.Drawing.SolidBrush (C "#c57b36")
    $g.FillRectangle($pot, $px-$ps*.28, $py+$ps*.18, $ps*.56, $ps*.44)
    $pot.Dispose()
    $leafTheme = @{ light="#bff05a"; dark="#3d8f2c" }
    for ($i=0; $i -lt 7; $i++) {
      Draw-Leaf $g ($px + [Math]::Cos($i)*$ps*.22) ($py + [Math]::Sin($i*1.7)*$ps*.16) ($ps*.18) $leafTheme ($i*48)
    }
  }
  if ($Mode -eq "rain") {
    $rainPen = Pen (CA 110 "#5e9fbd") 5
    for ($i=0; $i -lt 38; $i++) {
      $x = ($i * 71) % 1080
      $y = 60 + (($i * 97) % 640)
      $g.DrawLine($rainPen, $x, $y, $x-22, $y+55)
    }
    $rainPen.Dispose()
  }
  if ($Mode -eq "night") {
    $star = New-Object System.Drawing.SolidBrush (C "#fff2a4")
    for ($i=0; $i -lt 18; $i++) {
      $g.FillEllipse($star, 230+(($i*77)%600), 210+(($i*43)%270), 9, 9)
    }
    $star.Dispose()
  }
  $g.Dispose()
  Save-Png $bmp "backgrounds\$Id.png"
}

$Manifest = [ordered]@{
  version = 1
  assetPackVersion = "png-pack-1.1"
  generatedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  format = "png"
  frameSize = @{ egg=256; child=320; adult=360 }
  style = "original warm cute 2D mobile pet game, painterly/cel hybrid, kid-friendly, non-copyrighted"
  eggs = @()
  children = @()
  adults = @()
  spritesheets = @()
  ui = @()
  backgrounds = @()
}

foreach ($Theme in $Themes) {
  $bmp = New-Bmp 512 512; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
  Draw-EggArt $g $Theme 0 0 512 0 $false
  $g.Dispose(); Save-Png $bmp "png\eggs\$($Theme.egg).png"
  $Manifest.eggs += [ordered]@{ id=$Theme.egg; name=$Theme.name; theme=$Theme.id; file="assets/png/eggs/$($Theme.egg).png" }

  foreach ($anim in @("idle","hatch")) {
    $frames = if ($anim -eq "hatch") { 6 } else { 4 }
    $bmp = New-Bmp (256*$frames) 256; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
    for ($f=0; $f -lt $frames; $f++) { Draw-EggArt $g $Theme (256*$f) 0 256 $f ($anim -eq "hatch" -and $f -gt 1) }
    $g.Dispose(); Save-Png $bmp "spritesheets\eggs\$($Theme.egg)_$anim.png"
    $Manifest.spritesheets += [ordered]@{ id="$($Theme.egg)_$anim"; owner=$Theme.egg; kind="egg"; animation=$anim; frames=$frames; frameWidth=256; frameHeight=256; file="assets/spritesheets/eggs/$($Theme.egg)_$anim.png" }
  }

  foreach ($ChildType in $ChildTypes) {
    $childId = "$($Theme.id)_child_$($ChildType.id)"
    $bmp = New-Bmp 512 512; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
    Draw-CreatureArt $g $Theme $ChildType $null 0 0 512 0 "idle"
    $g.Dispose(); Save-Png $bmp "png\children\$childId.png"
    $Manifest.children += [ordered]@{ id=$childId; name="$($ChildType.name)"; eggId=$Theme.egg; theme=$Theme.id; personality=$ChildType.id; type=$ChildType.id; file="assets/png/children/$childId.png" }

    foreach ($anim in @("idle","happy","eat","play","wash","sleep","sad")) {
      $bmp = New-Bmp (320*4) 320; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
      for ($f=0; $f -lt 4; $f++) { Draw-CreatureArt $g $Theme $ChildType $null (320*$f) 0 320 $f $anim }
      $g.Dispose(); Save-Png $bmp "spritesheets\children\$($childId)_$anim.png"
      $Manifest.spritesheets += [ordered]@{ id="$($childId)_$anim"; owner=$childId; kind="child"; animation=$anim; frames=4; frameWidth=320; frameHeight=320; file="assets/spritesheets/children/$($childId)_$anim.png" }
    }

    foreach ($AdultType in $AdultTypes) {
      $adultId = "$($Theme.id)_$($ChildType.id)_adult_$($AdultType.id)"
      $bmp = New-Bmp 640 640; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
      Draw-CreatureArt $g $Theme $ChildType $AdultType 0 0 640 0 "idle"
      $g.Dispose(); Save-Png $bmp "png\adults\$adultId.png"
      $Manifest.adults += [ordered]@{ id=$adultId; childId=$childId; theme=$Theme.id; personality=$ChildType.id; childType=$ChildType.id; resultType=$AdultType.id; type=$AdultType.id; file="assets/png/adults/$adultId.png" }

      foreach ($anim in @("idle","happy","sleep")) {
        $bmp = New-Bmp (360*4) 360; $g = New-G $bmp; $g.Clear([System.Drawing.Color]::Transparent)
        for ($f=0; $f -lt 4; $f++) { Draw-CreatureArt $g $Theme $ChildType $AdultType (360*$f) 0 360 $f $anim }
        $g.Dispose(); Save-Png $bmp "spritesheets\adults\$($adultId)_$anim.png"
        $Manifest.spritesheets += [ordered]@{ id="$($adultId)_$anim"; owner=$adultId; kind="adult"; animation=$anim; frames=4; frameWidth=360; frameHeight=360; file="assets/spritesheets/adults/$($adultId)_$anim.png" }
      }
    }
  }
}

$ButtonData = @(
  @{ id="feed"; label="Feed"; top="#ff7257"; bottom="#d83c2c"; icon="#ff7257" },
  @{ id="play"; label="Play"; top="#8ddb35"; bottom="#39a325"; icon="#8ddb35" },
  @{ id="wash"; label="Wash"; top="#3ed5c9"; bottom="#158d9b"; icon="#3ed5c9" },
  @{ id="sleep"; label="Sleep"; top="#5c70df"; bottom="#273d9c"; icon="#5c70df" },
  @{ id="pet"; label="Pet"; top="#86d42c"; bottom="#3b991c"; icon="#86d42c" },
  @{ id="snack"; label="Snack"; top="#ff9cc5"; bottom="#d44c84"; icon="#ff9cc5" },
  @{ id="dex"; label="Dex"; top="#ffd65a"; bottom="#d38a20"; icon="#ffd65a" },
  @{ id="settings"; label="Settings"; top="#b9c0c6"; bottom="#78828b"; icon="#b9c0c6" }
)
foreach ($b in $ButtonData) {
  Make-Icon $b.id $b.icon
  Make-Button $b.id $b.label $b.top $b.bottom
  $Manifest.ui += [ordered]@{ id=$b.id; icon="assets/ui/icons/icon_$($b.id).png"; button="assets/ui/buttons/button_$($b.id).png" }
}

Make-Background "room_day" "day"
Make-Background "room_night" "night"
Make-Background "room_rain" "rain"
$Manifest.backgrounds += [ordered]@{ id="room_day"; file="assets/backgrounds/room_day.png"; width=$BackgroundWidth; height=$BackgroundHeight }
$Manifest.backgrounds += [ordered]@{ id="room_night"; file="assets/backgrounds/room_night.png"; width=$BackgroundWidth; height=$BackgroundHeight }
$Manifest.backgrounds += [ordered]@{ id="room_rain"; file="assets/backgrounds/room_rain.png"; width=$BackgroundWidth; height=$BackgroundHeight }

$panel = New-Bmp 560 420; $g = New-G $panel; $g.Clear([System.Drawing.Color]::Transparent)
Draw-RoundedBox $g 14 14 532 392 28 "#fff9df" "#ead9aa" "#6b4a28" 6
foreach ($i in 0..3) {
  $y = 72 + $i*78
  Draw-RoundedBox $g 110 $y 360 34 16 "#fff27a" "#e44641" "#7b5729" 3
}
$g.Dispose(); Save-Png $panel "ui\panels\status_panel.png"
$Manifest.ui += [ordered]@{ id="status_panel"; file="assets/ui/panels/status_panel.png" }

$nameplate = New-Bmp 900 140; $g = New-G $nameplate; $g.Clear([System.Drawing.Color]::Transparent)
Draw-RoundedBox $g 18 18 864 100 46 "#fff8d8" "#eecb75" "#6b4a28" 8
Draw-Leaf $g 92 66 32 $Themes[0] -30
Draw-TextCenter $g "Young Friend" 42 180 25 540 84 "#6b4a28" "#fff8d8"
$g.Dispose(); Save-Png $nameplate "ui\panels\top_nameplate.png"
$Manifest.ui += [ordered]@{ id="top_nameplate"; file="assets/ui/panels/top_nameplate.png" }

$StyleReference = Join-Path $AssetRoot "style\ai_target_quality.png"
$EggReference = Join-Path $AssetRoot "style\reference_eggs_4x2.png"
if (Test-Path -LiteralPath $StyleReference) {
  $Manifest.styleReference = "assets/style/ai_target_quality.png"
} elseif (Test-Path -LiteralPath $EggReference) {
  $Manifest.styleReference = "assets/style/reference_eggs_4x2.png"
}

$ManifestPath = Join-Path $AssetRoot "manifest.json"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$ManifestJson = $Manifest | ConvertTo-Json -Depth 8 -Compress
[System.IO.File]::WriteAllText($ManifestPath, ($ManifestJson + "`n"), $Utf8NoBom)

$Guide = @"
# PNG Asset Pack Guide

This pack replaces the previous SVG set. All production-facing assets are PNG.

Style target:
- Original warm 2D mobile pet-game art.
- Painterly/cel hybrid with thick friendly silhouettes.
- Kid-friendly creatures with large sparkling eyes.
- Cozy indoor garden UI, soft panels, glossy rounded buttons.
- Do not copy existing commercial characters or exact UI.

Content:
- 8 egg PNGs and egg idle/hatch spritesheets.
- 32 child creature PNGs and idle/happy/eat/play/wash/sleep/sad spritesheets.
- 256 adult creature PNGs and idle/happy/sleep spritesheets.
- 8 action icons and 8 action buttons.
- 3 room backgrounds.
- Status panel and nameplate UI pieces.
- Background PNGs are generated at 720x1280 to keep initial load lighter.

Sprite playback:
- Egg frames: 256x256.
- Child frames: 320x320.
- Adult frames: 360x360.
- Most animations are 4 frames, egg hatch is 6 frames.

Naming:
- Eggs: assets/png/eggs/egg_{theme}.png
- Children: assets/png/children/{theme}_child_{personality}.png
- Adults: assets/png/adults/{theme}_{personality}_adult_{resultType}.png
- Spritesheets append _{motion}.png to the matching entity id.

Fallback policy:
- The app may start without this generated pack.
- AssetManager exposes conventional fallback paths and descriptor status so UI can render a placeholder on image error.
- A manifest is considered usable for content only when eggs, children, and adults are all populated.
"@
[System.IO.File]::WriteAllText((Join-Path $AssetRoot "style\PNG_ASSET_GUIDE.md"), $Guide, $Utf8NoBom)

Write-Output "PNG eggs: $($Manifest.eggs.Count)"
Write-Output "PNG children: $($Manifest.children.Count)"
Write-Output "PNG adults: $($Manifest.adults.Count)"
Write-Output "Spritesheets: $($Manifest.spritesheets.Count)"
Write-Output "UI entries: $($Manifest.ui.Count)"
Write-Output "Backgrounds: $($Manifest.backgrounds.Count)"
