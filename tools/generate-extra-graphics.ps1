$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$AssetRoot = Join-Path $Root "assets"

$Dirs = @(
  "ui\tutorial",
  "ui\effects",
  "ui\status-effects",
  "ui\minigames",
  "backgrounds\overlays"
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

function Save-Png($Bmp, $RelativePath) {
  $path = Join-Path $AssetRoot $RelativePath
  $Bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bmp.Dispose()
}

function Pen($Hex, $Width, $Alpha = 255) {
  return New-Object System.Drawing.Pen (CA $Alpha $Hex), ([float]$Width)
}

function Brush($Hex, $Alpha = 255) {
  return New-Object System.Drawing.SolidBrush (CA $Alpha $Hex)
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

function Draw-Star($G, $Cx, $Cy, $R, $Fill = "#fff279", $Alpha = 230) {
  $points = New-Object System.Drawing.PointF[] 8
  for ($i = 0; $i -lt 8; $i++) {
    $a = -[Math]::PI / 2 + $i * [Math]::PI / 4
    $rr = if ($i % 2 -eq 0) { $R } else { $R * 0.38 }
    $points[$i] = [System.Drawing.PointF]::new($Cx + [Math]::Cos($a) * $rr, $Cy + [Math]::Sin($a) * $rr)
  }
  $b = Brush $Fill $Alpha
  $G.FillPolygon($b, $points)
  $b.Dispose()
}

function Draw-Leaf($G, $Cx, $Cy, $S, $Angle = -25, $Alpha = 230) {
  $state = $G.Save()
  $G.TranslateTransform($Cx, $Cy)
  $G.RotateTransform($Angle)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddBezier(0, -$S, $S * 1.05, -$S * 0.48, $S * 0.92, $S * 0.72, 0, $S)
  $path.AddBezier(0, $S, -$S * 0.92, $S * 0.62, -$S * 1.05, -$S * 0.48, 0, -$S)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.RectangleF]::new(-$S, -$S, $S * 2, $S * 2)), (CA $Alpha "#c9f45a"), (CA $Alpha "#4a9b31"), 45
  $pen = Pen "#2f7136" ([Math]::Max(2, $S * 0.08)) $Alpha
  $G.FillPath($brush, $path)
  $G.DrawPath($pen, $path)
  $vein = Pen "#ffffff" ([Math]::Max(1, $S * 0.035)) 110
  $G.DrawLine($vein, 0, -$S * 0.62, 0, $S * 0.62)
  $vein.Dispose(); $pen.Dispose(); $brush.Dispose(); $path.Dispose()
  $G.Restore($state)
}

function Draw-Hand($G, $Drag = $false) {
  $skin = Brush "#ffe4c7"
  $line = Pen "#8a5c42" 7
  $shadow = Brush "#8b5e3c" 38
  $G.FillEllipse($shadow, 86, 174, 96, 32)
  $G.FillEllipse($skin, 92, 104, 58, 92)
  $G.FillRectangle($skin, 108, 56, 28, 96)
  $G.FillEllipse($skin, 103, 42, 38, 42)
  $G.FillEllipse($skin, 139, 116, 24, 52)
  $G.FillEllipse($skin, 158, 122, 23, 44)
  $G.FillEllipse($skin, 176, 128, 22, 36)
  $G.DrawArc($line, 103, 42, 38, 42, 198, 250)
  $G.DrawLine($line, 108, 62, 108, 144)
  $G.DrawArc($line, 92, 104, 58, 92, 102, 202)
  $G.DrawArc($line, 139, 116, 24, 52, 285, 150)
  $G.DrawArc($line, 158, 122, 23, 44, 285, 150)
  $G.DrawArc($line, 176, 128, 22, 36, 285, 150)
  if ($Drag) {
    $arrowPen = Pen "#54c6ec" 8 230
    $arrowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $arrowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
    $G.DrawArc($arrowPen, 42, 50, 162, 132, 210, 220)
    $arrowPen.Dispose()
  } else {
    $ring = Pen "#fff279" 7 220
    $G.DrawEllipse($ring, 86, 28, 68, 68)
    $G.DrawEllipse($ring, 73, 15, 94, 94)
    $ring.Dispose()
  }
  $skin.Dispose(); $line.Dispose(); $shadow.Dispose()
}

function Draw-Arrow($G) {
  $pen = Pen "#ffca3a" 28 235
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
  $G.DrawBezier($pen, 48, 168, 86, 78, 150, 72, 208, 104)
  $shine = Pen "#fff6ae" 8 210
  $shine.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $shine.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $G.DrawBezier($shine, 58, 156, 94, 92, 146, 86, 194, 108)
  $shine.Dispose(); $pen.Dispose()
}

function Draw-Glow($G, $Color1, $Color2, $Stars = $false) {
  for ($i = 5; $i -ge 1; $i--) {
    $alpha = 26 * $i
    $b = Brush $Color1 $alpha
    $r = 24 * $i
    $G.FillEllipse($b, 128 - $r, 128 - $r, $r * 2, $r * 2)
    $b.Dispose()
  }
  $core = Brush $Color2 115
  $G.FillEllipse($core, 66, 66, 124, 124)
  $core.Dispose()
  if ($Stars) {
    Draw-Star $G 72 82 18 "#ffffff" 220
    Draw-Star $G 186 90 14 "#fff279" 230
    Draw-Star $G 96 188 13 "#ffffff" 210
    Draw-Star $G 178 176 20 "#fff279" 210
  }
}

function Draw-Badge($G) {
  $path = Round-Rect 28 56 200 132 28
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.RectangleF]::new(28, 56, 200, 132)), (C "#ffef75"), (C "#ff8c4a"), 90
  $pen = Pen "#8a5a2f" 7
  $G.FillPath($brush, $path)
  $G.DrawPath($pen, $path)
  $font = New-Object System.Drawing.Font "Arial", 44, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $textBrush = Brush "#ffffff"
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $G.DrawString("NEW", $font, $textBrush, [System.Drawing.RectangleF]::new(28, 57, 200, 130), $format)
  Draw-Star $G 52 58 16 "#ffffff" 230
  $format.Dispose(); $textBrush.Dispose(); $font.Dispose(); $pen.Dispose(); $brush.Dispose(); $path.Dispose()
}

function Make-Tutorial($Name) {
  $bmp = New-Bmp 256 256
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  switch ($Name) {
    "pointer_tap" { Draw-Hand $g $false }
    "pointer_drag" { Draw-Hand $g $true }
    "guide_arrow" { Draw-Arrow $g; Draw-Star $g 54 64 14; Draw-Star $g 208 166 12 "#ffffff" 210 }
    "guide_sparkle" {
      for ($i=0; $i -lt 12; $i++) {
        $angle = $i * [Math]::PI / 6
        Draw-Star $g (128 + [Math]::Cos($angle) * 72) (128 + [Math]::Sin($angle) * 48) (8 + ($i % 3) * 4) @("#fff279", "#ffffff", "#aef5ff")[$i % 3] 220
      }
    }
  }
  $g.Dispose()
  Save-Png $bmp "ui\tutorial\$Name.png"
}

function Make-Effect($Name) {
  $bmp = New-Bmp 256 256
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  switch ($Name) {
    "hatch_glow" { Draw-Glow $g "#ffe76a" "#fff9c7" $false }
    "hatch_crack_spark" {
      Draw-Star $g 75 88 20 "#fff279" 230
      Draw-Star $g 180 108 15 "#ffffff" 230
      Draw-Star $g 130 166 18 "#ffe76a" 220
      $p = Pen "#fff4b3" 8 230
      $p.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
      $g.DrawLines($p, @([System.Drawing.PointF]::new(110,70),[System.Drawing.PointF]::new(130,104),[System.Drawing.PointF]::new(116,136),[System.Drawing.PointF]::new(150,174)))
      $p.Dispose()
    }
    "evolve_glow" { Draw-Glow $g "#aef5ff" "#fff8aa" $true }
    "evolve_stars" {
      foreach ($item in @(@(58,58,18),@(122,42,13),@(196,74,21),@(72,150,15),@(150,138,22),@(202,190,13),@(112,210,17))) {
        Draw-Star $g $item[0] $item[1] $item[2] @("#fff279", "#ffffff", "#bdf7ff")[$item[2] % 3] 225
      }
    }
    "new_dex_badge" { Draw-Badge $g }
  }
  $g.Dispose()
  Save-Png $bmp "ui\effects\$Name.png"
}

function Make-Status($Name) {
  $bmp = New-Bmp 256 256
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  switch ($Name) {
    "hungry_bubble" {
      $bubble = Brush "#ffffff" 225
      $line = Pen "#8bc4d6" 5 220
      $g.FillEllipse($bubble, 38, 54, 180, 126)
      $g.DrawEllipse($line, 38, 54, 180, 126)
      $font = New-Object System.Drawing.Font "Arial", 54, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
      $tb = Brush "#6b5a3a"
      $g.DrawString("...", $font, $tb, 82, 80)
      $tb.Dispose(); $font.Dispose(); $line.Dispose(); $bubble.Dispose()
    }
    "happy_spark" { Draw-Star $g 128 128 54 "#fff279" 235; Draw-Star $g 72 74 18 "#ffffff" 220; Draw-Star $g 190 184 20 "#aef5ff" 220 }
    "clean_sparkle" {
      Draw-Star $g 126 104 36 "#ffffff" 230
      $b = Brush "#aef5ff" 185
      $g.FillEllipse($b, 54, 142, 42, 42)
      $g.FillEllipse($b, 158, 144, 52, 52)
      $g.FillEllipse($b, 174, 72, 26, 26)
      $b.Dispose()
    }
    "sleepy_zzz" {
      $font = New-Object System.Drawing.Font "Arial", 64, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
      $b = Brush "#6f76c8" 230
      $g.DrawString("Z", $font, $b, 68, 60)
      $g.DrawString("z", $font, $b, 132, 116)
      $g.DrawString("z", $font, $b, 174, 64)
      $b.Dispose(); $font.Dispose()
    }
    "messy_dust" {
      $dust = Brush "#b8a982" 145
      foreach ($item in @(@(60,90,34),@(118,70,42),@(166,112,36),@(78,160,46),@(150,174,52),@(198,150,26))) {
        $g.FillEllipse($dust, $item[0], $item[1], $item[2], $item[2])
      }
      $dust.Dispose()
    }
  }
  $g.Dispose()
  Save-Png $bmp "ui\status-effects\$Name.png"
}

function Draw-IconBack($G) {
  $path = Round-Rect 6 6 84 84 18
  $b = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.RectangleF]::new(6, 6, 84, 84)), (C "#fff9df"), (C "#d8f3e1"), 90
  $p = Pen "#6b8b62" 3 210
  $G.FillPath($b, $path)
  $G.DrawPath($p, $path)
  $p.Dispose(); $b.Dispose(); $path.Dispose()
}

function Make-Minigame($Name) {
  $bmp = New-Bmp 96 96
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  Draw-IconBack $g
  switch ($Name) {
    "minigame_food_catch" {
      $b = Brush "#f24b3a"; $g.FillEllipse($b, 28, 28, 35, 32); Draw-Leaf $g 62 28 8 35; $b.Dispose()
    }
    "minigame_star_follow" {
      Draw-Star $g 48 48 24 "#fff279" 240; $p = Pen "#54c6ec" 4 220; $g.DrawArc($p, 18, 18, 60, 58, 15, 250); $p.Dispose()
    }
    "minigame_bubble_wash" {
      $b = Brush "#aef5ff" 190; foreach($i in @(@(24,40,24),@(44,22,30),@(58,50,20))) { $g.FillEllipse($b,$i[0],$i[1],$i[2],$i[2]) }; $b.Dispose()
    }
    "minigame_blanket_set" {
      $path = Round-Rect 22 40 54 30 8; $b = Brush "#9fd0ff"; $p=Pen "#4d77b7" 3; $g.FillPath($b,$path); $g.DrawPath($p,$path); $p.Dispose(); $b.Dispose(); $path.Dispose()
      $moon = Brush "#ffe76a"; $g.FillPie($moon, 32, 22, 34, 34, 95, 220); $moon.Dispose()
    }
    "minigame_memory_cards" {
      foreach($x in @(24,42,60)) { $path=Round-Rect $x 30 22 32 5; $b=Brush "#ffffff"; $p=Pen "#7a8cbd" 2; $g.FillPath($b,$path); $g.DrawPath($p,$path); $p.Dispose(); $b.Dispose(); $path.Dispose() }
      Draw-Star $g 53 47 7 "#ffca3a" 230
    }
    "minigame_cloud_jump" {
      $b = Brush "#ffffff"; $g.FillEllipse($b,22,48,28,20); $g.FillEllipse($b,40,40,34,26); $g.FillEllipse($b,58,50,18,16); $b.Dispose()
      $p=Pen "#7dd46b" 4 220; $p.EndCap=[System.Drawing.Drawing2D.LineCap]::ArrowAnchor; $g.DrawArc($p,30,18,34,40,180,170); $p.Dispose()
    }
    "minigame_seed_care" {
      $seed=Brush "#9b6a2d"; $g.FillEllipse($seed,42,54,14,20); $seed.Dispose(); Draw-Leaf $g 42 44 12 -45; Draw-Leaf $g 56 44 12 45
    }
    "minigame_clue_find" {
      $p=Pen "#5d6c8f" 5; $g.DrawEllipse($p,26,24,34,34); $g.DrawLine($p,55,55,72,72); $p.Dispose(); Draw-Star $g 68 28 8 "#fff279" 230
    }
  }
  $g.Dispose()
  Save-Png $bmp "ui\minigames\$Name.png"
}

function Make-Overlay($Name) {
  $bmp = New-Bmp 720 720
  $g = New-G $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  switch ($Name) {
    "leaf_overlay" {
      for ($i=0; $i -lt 18; $i++) { Draw-Leaf $g (40 + (($i*83)%640)) (50 + (($i*137)%620)) (18 + ($i%4)*6) (($i*41)%360) 92 }
    }
    "water_overlay" {
      $b = Brush "#86dcff" 76
      for ($i=0; $i -lt 18; $i++) { $s=22+($i%5)*9; $g.FillEllipse($b, 36+(($i*97)%640), 48+(($i*131)%600), $s, $s) }
      $b.Dispose()
    }
    "spark_overlay" {
      for ($i=0; $i -lt 26; $i++) { Draw-Star $g (35+(($i*71)%650)) (45+(($i*107)%630)) (7+($i%4)*4) @("#fff279","#ffffff","#aef5ff")[$i%3] 95 }
    }
    "sleep_overlay" {
      $font = New-Object System.Drawing.Font "Arial", 44, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
      $b = Brush "#6f76c8" 88
      for ($i=0; $i -lt 14; $i++) { $g.DrawString("Z", $font, $b, 42+(($i*91)%620), 44+(($i*143)%590)) }
      $b.Dispose(); $font.Dispose()
    }
    "rain_overlay" {
      $p = Pen "#69acd0" 4 82
      $p.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $p.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      for ($i=0; $i -lt 44; $i++) { $x=20+(($i*53)%700); $y=10+(($i*97)%690); $g.DrawLine($p,$x,$y,$x-18,$y+48) }
      $p.Dispose()
    }
  }
  $g.Dispose()
  Save-Png $bmp "backgrounds\overlays\$Name.png"
}

$tutorial = @("pointer_tap", "pointer_drag", "guide_arrow", "guide_sparkle")
$effects = @("hatch_glow", "hatch_crack_spark", "evolve_glow", "evolve_stars", "new_dex_badge")
$statusEffects = @("hungry_bubble", "happy_spark", "clean_sparkle", "sleepy_zzz", "messy_dust")
$minigames = @("minigame_food_catch", "minigame_star_follow", "minigame_bubble_wash", "minigame_blanket_set", "minigame_memory_cards", "minigame_cloud_jump", "minigame_seed_care", "minigame_clue_find")
$overlays = @("leaf_overlay", "water_overlay", "spark_overlay", "sleep_overlay", "rain_overlay")

foreach ($id in $tutorial) { Make-Tutorial $id }
foreach ($id in $effects) { Make-Effect $id }
foreach ($id in $statusEffects) { Make-Status $id }
foreach ($id in $minigames) { Make-Minigame $id }
foreach ($id in $overlays) { Make-Overlay $id }

function Get-Label($Id) {
  return (Get-Culture).TextInfo.ToTitleCase(($Id -replace "_", " "))
}

function To-PathObject($Ids, $Prefix) {
  $map = [pscustomobject]@{}
  foreach ($id in $Ids) {
    $entry = [pscustomobject]@{
      id = $id
      label = Get-Label $id
      file = "$Prefix/$id.png"
    }
    Add-Member -InputObject $map -NotePropertyName $id -NotePropertyValue $entry -Force
  }
  return $map
}

$ManifestPath = Join-Path $AssetRoot "manifest.json"
$manifestJson = [System.IO.File]::ReadAllText($ManifestPath, [System.Text.Encoding]::UTF8)
$manifest = $manifestJson | ConvertFrom-Json
Add-Member -InputObject $manifest -NotePropertyName assetPackVersion -NotePropertyValue "ai-sheet-pack-extra-1" -Force
Add-Member -InputObject $manifest -NotePropertyName sourceSheetVersion -NotePropertyValue "ai-sheets-local-1" -Force

foreach ($egg in @($manifest.eggs)) {
  Add-Member -InputObject $egg -NotePropertyName description -NotePropertyValue "A warm illustrated egg for the $($egg.theme) theme." -Force
  Add-Member -InputObject $egg -NotePropertyName hint -NotePropertyValue "Care history guides which child creature hatches from this egg." -Force
}

foreach ($child in @($manifest.children)) {
  Add-Member -InputObject $child -NotePropertyName description -NotePropertyValue "A cute child creature with the $($child.theme) theme and $($child.personality) personality." -Force
  Add-Member -InputObject $child -NotePropertyName hint -NotePropertyValue "Daily care and minigame history help this creature evolve." -Force
}

foreach ($adult in @($manifest.adults)) {
  Add-Member -InputObject $adult -NotePropertyName description -NotePropertyValue "An adult result for the $($adult.theme) theme, $($adult.personality) personality, and $($adult.resultType) result." -Force
  Add-Member -InputObject $adult -NotePropertyName hint -NotePropertyValue "This form is discovered through the final care result." -Force
}

foreach ($background in @($manifest.backgrounds)) {
  Add-Member -InputObject $background -NotePropertyName name -NotePropertyValue (Get-Label $background.id) -Force
  Add-Member -InputObject $background -NotePropertyName description -NotePropertyValue "A cozy indoor garden background for the pet stage." -Force
}

foreach ($ui in @($manifest.ui)) {
  Add-Member -InputObject $ui -NotePropertyName label -NotePropertyValue (Get-Label $ui.id) -Force
}

foreach ($sheet in @($manifest.spritesheets)) {
  $frameCount = if ($sheet.frames) { [int]$sheet.frames } else { 4 }
  Add-Member -InputObject $sheet -NotePropertyName frameCount -NotePropertyValue $frameCount -Force
  Add-Member -InputObject $sheet -NotePropertyName sheetWidth -NotePropertyValue ([int]$sheet.frameWidth * $frameCount) -Force
  Add-Member -InputObject $sheet -NotePropertyName sheetHeight -NotePropertyValue ([int]$sheet.frameHeight) -Force
}

Add-Member -InputObject $manifest -NotePropertyName tutorial -NotePropertyValue (To-PathObject $tutorial "assets/ui/tutorial") -Force
Add-Member -InputObject $manifest -NotePropertyName effects -NotePropertyValue (To-PathObject $effects "assets/ui/effects") -Force
Add-Member -InputObject $manifest -NotePropertyName statusEffects -NotePropertyValue (To-PathObject $statusEffects "assets/ui/status-effects") -Force
Add-Member -InputObject $manifest -NotePropertyName minigameIcons -NotePropertyValue (To-PathObject $minigames "assets/ui/minigames") -Force
Add-Member -InputObject $manifest -NotePropertyName backgroundOverlays -NotePropertyValue (To-PathObject $overlays "assets/backgrounds/overlays") -Force

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($ManifestPath, (($manifest | ConvertTo-Json -Depth 12) + "`n"), $Utf8NoBom)

Write-Output "tutorial=$($tutorial.Count)"
Write-Output "effects=$($effects.Count)"
Write-Output "statusEffects=$($statusEffects.Count)"
Write-Output "minigameIcons=$($minigames.Count)"
Write-Output "backgroundOverlays=$($overlays.Count)"
