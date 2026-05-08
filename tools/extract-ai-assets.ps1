$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = (Get-Location).Path
$AssetRoot = Join-Path $Root "assets"
$SheetRoot = Join-Path $AssetRoot "_ai_sheets"

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class AssetImageOps
{
    public static void CropCell(string src, int cols, int rows, int col, int row, string dest, int outW, int outH, bool removeBg)
    {
        using (var sheet = new Bitmap(src))
        {
            float cellW = sheet.Width / (float)cols;
            float cellH = sheet.Height / (float)rows;
            float insetX = cellW * 0.035f;
            float insetY = cellH * 0.035f;
            var srcRect = new RectangleF(col * cellW + insetX, row * cellH + insetY, cellW - insetX * 2, cellH - insetY * 2);

            using (var cell = new Bitmap((int)Math.Ceiling(srcRect.Width), (int)Math.Ceiling(srcRect.Height), PixelFormat.Format32bppArgb))
            using (var g = Graphics.FromImage(cell))
            {
                SetQuality(g);
                g.Clear(Color.Transparent);
                g.DrawImage(sheet, new RectangleF(0, 0, cell.Width, cell.Height), srcRect, GraphicsUnit.Pixel);
                if (removeBg) RemoveEdgeBackground(cell);
                SaveTrimmed(cell, dest, outW, outH, removeBg ? 0.075f : 0.02f);
            }
        }
    }

    public static void CropRect(string src, int x, int y, int w, int h, string dest, int outW, int outH, bool removeBg)
    {
        using (var sheet = new Bitmap(src))
        using (var cell = new Bitmap(w, h, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(cell))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            g.DrawImage(sheet, new RectangleF(0, 0, w, h), new RectangleF(x, y, w, h), GraphicsUnit.Pixel);
            if (removeBg) RemoveEdgeBackground(cell);
            SaveTrimmed(cell, dest, outW, outH, removeBg ? 0.075f : 0.02f);
        }
    }

    public static void ResizeCover(string src, string dest, int outW, int outH)
    {
        using (var img = new Bitmap(src))
        using (var output = new Bitmap(outW, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            float scale = Math.Max(outW / (float)img.Width, outH / (float)img.Height);
            float sw = outW / scale;
            float sh = outH / scale;
            var srcRect = new RectangleF((img.Width - sw) / 2f, (img.Height - sh) / 2f, sw, sh);
            g.DrawImage(img, new RectangleF(0, 0, outW, outH), srcRect, GraphicsUnit.Pixel);
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            output.Save(dest, ImageFormat.Png);
        }
    }

    static void SetQuality(Graphics g)
    {
        g.SmoothingMode = SmoothingMode.HighQuality;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
    }

    static void SaveTrimmed(Bitmap source, string dest, int outW, int outH, float padRatio)
    {
        Rectangle bounds = FindContentBounds(source);
        using (var output = new Bitmap(outW, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            float pad = Math.Min(outW, outH) * padRatio;
            float scale = Math.Min((outW - pad * 2) / bounds.Width, (outH - pad * 2) / bounds.Height);
            float dw = bounds.Width * scale;
            float dh = bounds.Height * scale;
            var dstRect = new RectangleF((outW - dw) / 2f, (outH - dh) / 2f, dw, dh);
            g.DrawImage(source, dstRect, bounds, GraphicsUnit.Pixel);
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            output.Save(dest, ImageFormat.Png);
        }
    }

    static Rectangle FindContentBounds(Bitmap bmp)
    {
        int minX = bmp.Width, minY = bmp.Height, maxX = -1, maxY = -1;
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                if (bmp.GetPixel(x, y).A <= 24) continue;
                minX = Math.Min(minX, x);
                minY = Math.Min(minY, y);
                maxX = Math.Max(maxX, x);
                maxY = Math.Max(maxY, y);
            }
        }
        if (maxX < minX || maxY < minY) return new Rectangle(0, 0, bmp.Width, bmp.Height);
        int expand = Math.Max(4, Math.Min(bmp.Width, bmp.Height) / 80);
        minX = Math.Max(0, minX - expand);
        minY = Math.Max(0, minY - expand);
        maxX = Math.Min(bmp.Width - 1, maxX + expand);
        maxY = Math.Min(bmp.Height - 1, maxY + expand);
        return Rectangle.FromLTRB(minX, minY, maxX + 1, maxY + 1);
    }

    public static void BuildSpriteSheet(string basePng, string dest, int frameW, int frameH, string anim, int frames)
    {
        using (var img = new Bitmap(basePng))
        using (var sheet = new Bitmap(frameW * frames, frameH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(sheet))
        {
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.Clear(Color.Transparent);

            for (int f = 0; f < frames; f++)
            {
                DrawAnimFrame(g, img, f * frameW, 0, frameW, frameH, anim, f, frames);
            }

            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            sheet.Save(dest, ImageFormat.Png);
        }
    }

    public static void LabelButton(string src, string dest, string text)
    {
        using (var img = new Bitmap(src))
        using (var output = new Bitmap(img.Width, img.Height, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
            g.Clear(Color.Transparent);
            g.DrawImage(img, 0, 0, img.Width, img.Height);

            float size = img.Height * 0.22f;
            using (var font = new Font("Malgun Gothic", size, FontStyle.Bold, GraphicsUnit.Pixel))
            using (var path = new GraphicsPath())
            using (var sf = new StringFormat())
            {
                sf.Alignment = StringAlignment.Center;
                sf.LineAlignment = StringAlignment.Center;
                var rect = new RectangleF(0, img.Height * 0.57f, img.Width, img.Height * 0.34f);
                path.AddString(text, font.FontFamily, (int)FontStyle.Bold, size, rect, sf);
                using (var pen = new Pen(Color.FromArgb(130, 78, 36), Math.Max(4, img.Height * 0.035f)))
                    g.DrawPath(pen, path);
                using (var brush = new SolidBrush(Color.White))
                    g.FillPath(brush, path);
            }

            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            output.Save(dest, ImageFormat.Png);
        }
    }

    static void DrawAnimFrame(Graphics g, Bitmap img, int x, int y, int w, int h, string anim, int f, int frames)
    {
        float t = frames <= 1 ? 0 : f / (float)(frames - 1);
        float phase = (float)Math.Sin((Math.PI * 2.0 * f) / frames);
        float scaleX = 0.82f;
        float scaleY = 0.82f;
        float dx = 0;
        float dy = phase * h * -0.018f;
        float rot = 0;

        if (anim == "happy" || anim == "play") { dy = -Math.Abs(phase) * h * 0.055f; scaleY = 0.80f + Math.Abs(phase) * 0.04f; rot = phase * 3.0f; }
        else if (anim == "eat") { dx = (f % 2 == 0 ? -1 : 1) * w * 0.018f; scaleX = 0.83f; }
        else if (anim == "wash") { dy = phase * h * -0.012f; }
        else if (anim == "sleep") { dy = h * 0.015f; scaleY = 0.76f; scaleX = 0.86f; }
        else if (anim == "sad") { dy = h * 0.035f; scaleY = 0.78f; }
        else if (anim == "hatch") { rot = phase * 6.0f; dy = -Math.Abs(phase) * h * 0.035f; }

        var state = g.Save();
        g.TranslateTransform(x + w / 2f + dx, y + h / 2f + dy);
        g.RotateTransform(rot);
        var dst = new RectangleF(-w * scaleX / 2f, -h * scaleY / 2f, w * scaleX, h * scaleY);
        g.DrawImage(img, dst);
        g.Restore(state);

        if (anim == "happy" || anim == "play") DrawSparkles(g, x, y, w, h, f);
        if (anim == "eat") DrawApple(g, x, y, w, h, f);
        if (anim == "wash") DrawBubbles(g, x, y, w, h, f);
        if (anim == "sleep") DrawZ(g, x, y, w, h, f);
        if (anim == "hatch") DrawCrack(g, x, y, w, h, f, frames);
    }

    static void DrawSparkles(Graphics g, int x, int y, int w, int h, int f)
    {
        using (var b = new SolidBrush(Color.FromArgb(210, 255, 240, 88)))
        {
            Star(g, b, x + w * (0.18f + 0.03f * f), y + h * 0.24f, w * 0.035f);
            Star(g, b, x + w * (0.78f - 0.02f * f), y + h * 0.30f, w * 0.028f);
        }
    }

    static void Star(Graphics g, Brush b, float cx, float cy, float r)
    {
        PointF[] pts = new PointF[8];
        for (int i = 0; i < 8; i++)
        {
            double a = -Math.PI / 2 + i * Math.PI / 4;
            float rr = i % 2 == 0 ? r : r * 0.35f;
            pts[i] = new PointF(cx + (float)Math.Cos(a) * rr, cy + (float)Math.Sin(a) * rr);
        }
        g.FillPolygon(b, pts);
    }

    static void DrawApple(Graphics g, int x, int y, int w, int h, int f)
    {
        using (var b = new SolidBrush(Color.FromArgb(235, 239, 67, 55)))
        using (var leaf = new SolidBrush(Color.FromArgb(230, 82, 174, 59)))
        {
            float ax = x + w * (0.21f + f * 0.018f);
            float ay = y + h * 0.63f;
            g.FillEllipse(b, ax, ay, w * 0.10f, h * 0.085f);
            g.FillEllipse(leaf, ax + w * 0.07f, ay - h * 0.025f, w * 0.055f, h * 0.03f);
        }
    }

    static void DrawBubbles(Graphics g, int x, int y, int w, int h, int f)
    {
        using (var b = new SolidBrush(Color.FromArgb(170, 235, 252, 255)))
        using (var p = new Pen(Color.FromArgb(180, 90, 180, 210), Math.Max(2, w * 0.008f)))
        {
            for (int i = 0; i < 4; i++)
            {
                float s = w * (0.045f + 0.012f * ((i + f) % 2));
                float bx = x + w * (0.18f + 0.18f * i);
                float by = y + h * (0.36f - 0.025f * f + 0.04f * (i % 2));
                g.FillEllipse(b, bx, by, s, s);
                g.DrawEllipse(p, bx, by, s, s);
            }
        }
    }

    static void DrawZ(Graphics g, int x, int y, int w, int h, int f)
    {
        using (var font = new Font("Arial", w * 0.09f, FontStyle.Bold, GraphicsUnit.Pixel))
        using (var b = new SolidBrush(Color.FromArgb(220, 96, 93, 170)))
        {
            g.DrawString("Z", font, b, x + w * (0.70f + f * 0.01f), y + h * (0.22f - f * 0.02f));
        }
    }

    static void DrawCrack(Graphics g, int x, int y, int w, int h, int f, int frames)
    {
        if (f < 2) return;
        using (var p = new Pen(Color.FromArgb(245, 255, 245, 190), Math.Max(3, w * 0.018f)))
        {
            p.LineJoin = LineJoin.Round;
            float cx = x + w * 0.5f;
            float cy = y + h * 0.48f;
            g.DrawLines(p, new [] {
                new PointF(cx - w*.10f, cy - h*.05f),
                new PointF(cx - w*.02f, cy + h*.02f),
                new PointF(cx - w*.07f, cy + h*.11f),
                new PointF(cx + w*.06f, cy + h*.18f),
                new PointF(cx + w*.01f, cy + h*.27f)
            });
        }
    }

    static void RemoveEdgeBackground(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        Color c1 = bmp.GetPixel(2, 2);
        Color c2 = bmp.GetPixel(w - 3, 2);
        Color c3 = bmp.GetPixel(2, h - 3);
        Color c4 = bmp.GetPixel(w - 3, h - 3);
        int br = (c1.R + c2.R + c3.R + c4.R) / 4;
        int bg = (c1.G + c2.G + c3.G + c4.G) / 4;
        int bb = (c1.B + c2.B + c3.B + c4.B) / 4;
        bool[] seen = new bool[w * h];
        var q = new Queue<int>();
        Action<int,int> add = (px, py) => {
            if (px < 0 || py < 0 || px >= w || py >= h) return;
            int idx = py * w + px;
            if (seen[idx]) return;
            Color c = bmp.GetPixel(px, py);
            if (!LooksLikeBg(c, br, bg, bb)) return;
            seen[idx] = true;
            q.Enqueue(idx);
        };
        for (int x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
        for (int y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
        while (q.Count > 0)
        {
            int idx = q.Dequeue();
            int px = idx % w;
            int py = idx / w;
            bmp.SetPixel(px, py, Color.Transparent);
            add(px + 1, py);
            add(px - 1, py);
            add(px, py + 1);
            add(px, py - 1);
        }
    }

    static bool LooksLikeBg(Color c, int br, int bg, int bb)
    {
        if (c.A < 20) return true;
        int dr = c.R - br, dg = c.G - bg, db = c.B - bb;
        int dist = dr * dr + dg * dg + db * db;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        bool closeCorner = dist < 80 * 80;
        bool paleCream = c.R > 222 && c.G > 210 && c.B > 180 && (max - min) < 70;
        return closeCorner || paleCream;
    }
}
"@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing

function CropCell($Src, $Cols, $Rows, $Col, $Row, $Dest, $W, $H, $RemoveBg = $true) {
  [AssetImageOps]::CropCell($Src, $Cols, $Rows, $Col, $Row, $Dest, $W, $H, $RemoveBg)
}

function CropRect($Src, $X, $Y, $SourceW, $SourceH, $Dest, $W, $H, $RemoveBg = $true) {
  [AssetImageOps]::CropRect($Src, $X, $Y, $SourceW, $SourceH, $Dest, $W, $H, $RemoveBg)
}

function Sprite($Base, $Dest, $W, $H, $Anim, $Frames) {
  [AssetImageOps]::BuildSpriteSheet($Base, $Dest, $W, $H, $Anim, $Frames)
}

$themes = @("leaf","drop","spark","flame","cloud","moon","stone","berry")
$eggIds = @("egg_leaf","egg_drop","egg_spark","egg_flame","egg_cloud","egg_moon","egg_stone","egg_berry")
$childTypes = @("care","play","sleep","mystery")
$adultTypes = @("balanced","lovely","wild","wise","sleepy","gourmet","rare","neglect")

$manifest = [ordered]@{
  version = 1
  format = "png"
  frameSize = [ordered]@{
    egg = 256
    child = 320
    adult = 360
  }
  source = "ai-painted atlas extraction"
  style = "original warm high-quality 2D mobile pet game art based on user reference quality, not copied from any existing game"
  eggs = @()
  children = @()
  adults = @()
  spritesheets = @()
  ui = @()
  backgrounds = @()
  sourceSheets = @()
}

$eggSheet = Join-Path $SheetRoot "eggs_4x2.png"
for ($i=0; $i -lt $eggIds.Count; $i++) {
  $id = $eggIds[$i]
  $dest = Join-Path $AssetRoot "png\eggs\$id.png"
  CropCell $eggSheet 4 2 ($i % 4) ([Math]::Floor($i / 4)) $dest 512 512 $true
  $manifest.eggs += [ordered]@{ id=$id; name="$($themes[$i]) egg"; theme=$themes[$i]; file="assets/png/eggs/$id.png" }
  foreach ($anim in @("idle","hatch")) {
    $frames = if ($anim -eq "hatch") { 6 } else { 4 }
    $sp = Join-Path $AssetRoot "spritesheets\eggs\$($id)_$anim.png"
    Sprite $dest $sp 256 256 $anim $frames
    $manifest.spritesheets += [ordered]@{ id="$($id)_$anim"; owner=$id; kind="egg"; animation=$anim; frames=$frames; frameWidth=256; frameHeight=256; file="assets/spritesheets/eggs/$($id)_$anim.png" }
  }
}

foreach ($theme in $themes) {
  $sheet = Join-Path $SheetRoot "children_$($theme)_4x1.png"
  for ($c=0; $c -lt $childTypes.Count; $c++) {
    $type = $childTypes[$c]
    $id = "$($theme)_child_$type"
    $dest = Join-Path $AssetRoot "png\children\$id.png"
    CropCell $sheet 4 1 $c 0 $dest 512 512 $true
    $manifest.children += [ordered]@{ id=$id; name="$theme $type child"; eggId="egg_$theme"; theme=$theme; personality=$type; type=$type; file="assets/png/children/$id.png" }
    foreach ($anim in @("idle","happy","eat","play","wash","sleep","sad")) {
      $sp = Join-Path $AssetRoot "spritesheets\children\$($id)_$anim.png"
      Sprite $dest $sp 320 320 $anim 4
      $manifest.spritesheets += [ordered]@{ id="$($id)_$anim"; owner=$id; kind="child"; animation=$anim; frames=4; frameWidth=320; frameHeight=320; file="assets/spritesheets/children/$($id)_$anim.png" }
    }
  }
}

foreach ($theme in $themes) {
  for ($r=0; $r -lt $childTypes.Count; $r++) {
    $childType = $childTypes[$r]
    $sheet = if ($theme -eq "leaf") { Join-Path $SheetRoot "adults_leaf_$($childType)_8x1.png" } else { Join-Path $SheetRoot "adults_$($theme)_8x4.png" }
    $rows = if ($theme -eq "leaf") { 1 } else { 4 }
    $row = if ($theme -eq "leaf") { 0 } else { $r }
    foreach ($adultType in $adultTypes) {
      $col = [Array]::IndexOf($adultTypes, $adultType)
      $id = "$($theme)_$($childType)_adult_$adultType"
      $dest = Join-Path $AssetRoot "png\adults\$id.png"
      CropCell $sheet 8 $rows $col $row $dest 640 640 $true
      $manifest.adults += [ordered]@{ id=$id; name="$theme $childType $adultType adult"; childId="$($theme)_child_$childType"; theme=$theme; personality=$childType; childType=$childType; resultType=$adultType; type=$adultType; file="assets/png/adults/$id.png" }
      foreach ($anim in @("idle","happy","sleep")) {
        $sp = Join-Path $AssetRoot "spritesheets\adults\$($id)_$anim.png"
        Sprite $dest $sp 360 360 $anim 4
        $manifest.spritesheets += [ordered]@{ id="$($id)_$anim"; owner=$id; kind="adult"; animation=$anim; frames=4; frameWidth=360; frameHeight=360; file="assets/spritesheets/adults/$($id)_$anim.png" }
      }
    }
  }
}

$uiSheet = Join-Path $SheetRoot "ui_atlas.png"
$uiIds = @("feed","play","wash","sleep","pet","snack","dex","settings")
<#
$labels = @{ feed="먹이"; play="놀기"; wash="씻기"; sleep="재우기"; pet="쓰다듬기"; snack="간식"; dex="도감"; settings="설정" }
for ($i=0; $i -lt $uiIds.Count; $i++) {
  $id = $uiIds[$i]
  $raw = Join-Path $AssetRoot "ui\icons\icon_$id.png"
  CropCell $uiSheet 4 3 ($i % 4) ([Math]::Floor($i / 4)) $raw 256 256 $true
  $buttonBase = Join-Path $AssetRoot "ui\buttons\button_$($id)_base.png"
  CropCell $uiSheet 4 3 ($i % 4) ([Math]::Floor($i / 4)) $buttonBase 512 180 $true
  $button = Join-Path $AssetRoot "ui\buttons\button_$id.png"
  [AssetImageOps]::LabelButton($buttonBase, $button, $labels[$id])
  Remove-Item -LiteralPath $buttonBase -Force
  $manifest.ui += [ordered]@{ id=$id; icon="assets/ui/icons/icon_$id.png"; button="assets/ui/buttons/button_$id.png" }
}

#>
CropCell $uiSheet 4 3 0 2 (Join-Path $AssetRoot "ui\panels\status_panel.png") 560 420 $true
CropCell $uiSheet 4 3 1 2 (Join-Path $AssetRoot "ui\panels\top_nameplate.png") 900 180 $true
CropCell $uiSheet 4 3 2 2 (Join-Path $AssetRoot "ui\panels\speech_heart.png") 360 240 $true
$manifest.ui += [ordered]@{ id="status_panel"; file="assets/ui/panels/status_panel.png" }
$manifest.ui += [ordered]@{ id="top_nameplate"; file="assets/ui/panels/top_nameplate.png" }
$manifest.ui += [ordered]@{ id="speech_heart"; file="assets/ui/panels/speech_heart.png" }

$uiItems = @(
  @{ id="feed"; rect=@(92,222,205,145) },
  @{ id="play"; rect=@(326,216,210,150) },
  @{ id="wash"; rect=@(552,218,215,150) },
  @{ id="sleep"; rect=@(1050,555,245,175) },
  @{ id="snack"; rect=@(1258,552,235,175) },
  @{ id="pet"; rect=@(58,450,190,165) },
  @{ id="dex"; rect=@(1075,792,245,170) },
  @{ id="settings"; rect=@(1330,785,175,170) }
)
foreach ($item in $uiItems) {
  $id = $item.id
  $r = $item.rect
  CropRect $uiSheet $r[0] $r[1] $r[2] $r[3] (Join-Path $AssetRoot "ui\icons\icon_$id.png") 256 256 $true
  CropRect $uiSheet $r[0] $r[1] $r[2] $r[3] (Join-Path $AssetRoot "ui\buttons\button_$id.png") 512 180 $true
  $manifest.ui += [ordered]@{ id=$id; icon="assets/ui/icons/icon_$id.png"; button="assets/ui/buttons/button_$id.png" }
}

CropRect $uiSheet 870 38 285 325 (Join-Path $AssetRoot "ui\panels\status_panel.png") 560 420 $true
CropRect $uiSheet 54 40 760 120 (Join-Path $AssetRoot "ui\panels\top_nameplate.png") 900 180 $true
CropRect $uiSheet 58 450 190 165 (Join-Path $AssetRoot "ui\panels\speech_heart.png") 360 240 $true
 
foreach ($bg in @("room_day","room_night","room_rain")) {
  $src = Join-Path $AssetRoot "backgrounds\$bg.png"
  $tmp = Join-Path $AssetRoot "backgrounds\$($bg)_tmp.png"
  Move-Item -LiteralPath $src -Destination $tmp -Force
  [AssetImageOps]::ResizeCover($tmp, $src, 1080, 1920)
  Remove-Item -LiteralPath $tmp -Force
  $manifest.backgrounds += [ordered]@{ id=$bg; file="assets/backgrounds/$bg.png" }
}

Get-ChildItem -Path $SheetRoot -Filter *.png | ForEach-Object {
  $manifest.sourceSheets += "assets/_ai_sheets/$($_.Name)"
}

$guide = @"
# AI Painted PNG Asset Pack

This pack replaces the generated-looking SVG/procedural PNG set.

Pipeline:
1. High-quality AI-painted atlas sheets are stored in `assets/_ai_sheets`.
2. Individual production PNGs are extracted into `assets/png`.
3. Animation spritesheets are generated from those painted base PNGs with small motion/effect passes.
4. UI pieces are extracted as icon/button-friendly graphics; Korean text can be overlaid by the app.

Important:
- The art direction follows the user's provided reference quality and mood.
- Designs are original and do not copy existing game characters, UI, logos, or exact branded style.
- Static creature PNGs have transparent backgrounds where the atlas allowed reliable edge background removal.

Frame sizes:
- Egg spritesheets: 256x256 per frame.
- Child spritesheets: 320x320 per frame.
- Adult spritesheets: 360x360 per frame.
"@
$utf8Bom = New-Object System.Text.UTF8Encoding($true)
[System.IO.File]::WriteAllText((Join-Path $AssetRoot "style\AI_PAINTED_ASSET_GUIDE.md"), $guide, $utf8Bom)
[System.IO.File]::WriteAllText((Join-Path $AssetRoot "manifest.json"), (($manifest | ConvertTo-Json -Depth 8) + "`n"), $utf8Bom)

Write-Output "eggs=$($manifest.eggs.Count)"
Write-Output "children=$($manifest.children.Count)"
Write-Output "adults=$($manifest.adults.Count)"
Write-Output "spritesheets=$($manifest.spritesheets.Count)"
Write-Output "ui=$($manifest.ui.Count)"
Write-Output "backgrounds=$($manifest.backgrounds.Count)"
