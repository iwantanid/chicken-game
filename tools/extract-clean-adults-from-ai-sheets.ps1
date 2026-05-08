param(
  [switch]$Apply
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = (Get-Location).Path
$AssetRoot = Join-Path $Root "assets"
$SheetRoot = Join-Path $AssetRoot "_ai_sheets"
$AdultPngRoot = Join-Path $AssetRoot "png\adults"
$AdultSpriteRoot = Join-Path $AssetRoot "spritesheets\adults"
$PreviewRoot = Join-Path $AssetRoot "tmp_clean_adult_extract_preview"
$BackupStamp = "2026-05-09_clean_ai_extract"
$PngBackupRoot = Join-Path $AdultPngRoot "backup_$BackupStamp"
$SpriteBackupRoot = Join-Path $AdultSpriteRoot "backup_$BackupStamp"

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;

public static class CleanAdultExtractOps
{
    public static void ExtractRow(string sheetPath, int rows, int row, string[] outputs, int outW, int outH)
    {
        using (var sheet = new Bitmap(sheetPath))
        {
            if (rows > 1)
            {
                ExtractFixedGridRow(sheet, rows, row, outputs, outW, outH);
                return;
            }

            float cellH = sheet.Height / (float)rows;
            var rowRect = new RectangleF(0, row * cellH, sheet.Width, cellH);
            using (var rowBmp = CopyRect(sheet, rowRect))
            {
                RemoveEdgeBackground(rowBmp);
                DespillMagenta(rowBmp);
                int[] centers = EstimateCenters(rowBmp, outputs.Length);
                for (int i = 0; i < outputs.Length; i++)
                {
                    float left = i == 0
                        ? Math.Max(0, centers[i] - (centers[i + 1] - centers[i]) * 0.48f)
                        : (centers[i - 1] + centers[i]) / 2f;
                    float right = i == outputs.Length - 1
                        ? Math.Min(rowBmp.Width, centers[i] + (centers[i] - centers[i - 1]) * 0.48f)
                        : (centers[i] + centers[i + 1]) / 2f;

                    using (var slot = CopyRect(rowBmp, new RectangleF(left, 0, Math.Max(8, right - left), rowBmp.Height)))
                    {
                        RemoveEdgeBackground(slot);
                        DespillMagenta(slot);
                        KeepMainSubject(slot);
                        NormalizeToIcon(slot, outputs[i], outW, outH);
                    }
                }
            }
        }
    }

    static void ExtractFixedGridRow(Bitmap sheet, int rows, int row, string[] outputs, int outW, int outH)
    {
        int cols = outputs.Length;
        float cellW = sheet.Width / (float)cols;
        float cellH = sheet.Height / (float)rows;
        for (int i = 0; i < outputs.Length; i++)
        {
            float insetX = cellW * 0.025f;
            float insetTop = cellH * 0.035f;
            float insetBottom = cellH * 0.055f;
            var rect = new RectangleF(
                i * cellW + insetX,
                row * cellH + insetTop,
                cellW - insetX * 2,
                cellH - insetTop - insetBottom
            );
            using (var slot = CopyRect(sheet, rect))
            {
                RemoveEdgeBackground(slot);
                DespillMagenta(slot);
                KeepMainSubject(slot);
                NormalizeToIcon(slot, outputs[i], outW, outH);
            }
        }
    }

    public static void BuildSpriteSheet(string basePng, string dest, string anim)
    {
        const int frameW = 360, frameH = 360, frames = 4;
        using (var img = new Bitmap(basePng))
        using (var sheet = new Bitmap(frameW * frames, frameH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(sheet))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            for (int f = 0; f < frames; f++) DrawFrame(g, img, f * frameW, 0, frameW, frameH, anim, f, frames);
            SavePng(sheet, dest);
        }
    }

    static Bitmap CopyRect(Bitmap source, RectangleF rect)
    {
        var bmp = new Bitmap((int)Math.Ceiling(rect.Width), (int)Math.Ceiling(rect.Height), PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(bmp))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            g.DrawImage(source, new RectangleF(0, 0, bmp.Width, bmp.Height), rect, GraphicsUnit.Pixel);
        }
        return bmp;
    }

    static int[] EstimateCenters(Bitmap bmp, int count)
    {
        int w = bmp.Width, h = bmp.Height;
        int[] density = new int[w];
        for (int x = 0; x < w; x++)
        {
            int n = 0;
            for (int y = 0; y < h; y++)
            {
                if (bmp.GetPixel(x, y).A > 18) n++;
            }
            density[x] = n;
        }

        int radius = Math.Max(4, w / 190);
        int[] smooth = new int[w];
        for (int x = 0; x < w; x++)
        {
            int sum = 0, n = 0;
            for (int dx = -radius; dx <= radius; dx++)
            {
                int nx = x + dx;
                if (nx < 0 || nx >= w) continue;
                sum += density[nx]; n++;
            }
            smooth[x] = sum / Math.Max(1, n);
        }

        int[] centers = new int[count];
        float nominal = w / (float)count;
        for (int i = 0; i < count; i++)
        {
            int center = (int)Math.Round((i + 0.5f) * nominal);
            int search = (int)Math.Round(nominal * 0.36f);
            int start = Math.Max(0, center - search);
            int end = Math.Min(w - 1, center + search);
            long weighted = 0, total = 0;
            for (int x = start; x <= end; x++)
            {
                int weight = Math.Max(0, smooth[x]);
                weighted += (long)x * weight;
                total += weight;
            }
            centers[i] = total > 0 ? (int)Math.Round(weighted / (double)total) : center;
        }
        return centers;
    }

    static void RemoveEdgeBackground(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        Color bg = AverageCorners(bmp);
        bool[] seen = new bool[w * h];
        var q = new Queue<int>();
        Action<int,int> add = (px, py) =>
        {
            if (px < 0 || py < 0 || px >= w || py >= h) return;
            int idx = py * w + px;
            if (seen[idx]) return;
            Color c = bmp.GetPixel(px, py);
            if (!LooksLikeBackground(c, bg)) return;
            seen[idx] = true;
            q.Enqueue(idx);
        };
        for (int x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
        for (int y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
        while (q.Count > 0)
        {
            int idx = q.Dequeue();
            int x = idx % w, y = idx / w;
            bmp.SetPixel(x, y, Color.Transparent);
            add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1);
        }
    }

    static Color AverageCorners(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        var pts = new [] { new Point(0,0), new Point(w-1,0), new Point(0,h-1), new Point(w-1,h-1) };
        int r = 0, g = 0, b = 0, a = 0;
        foreach (var p in pts)
        {
            Color c = bmp.GetPixel(p.X, p.Y);
            r += c.R; g += c.G; b += c.B; a += c.A;
        }
        return Color.FromArgb(a / 4, r / 4, g / 4, b / 4);
    }

    static bool LooksLikeBackground(Color c, Color bg)
    {
        if (c.A < 24) return true;
        bool bgIsMagenta = bg.R > 200 && bg.B > 200 && bg.G < 160;
        if (bgIsMagenta)
        {
            return c.R > 200 && c.B > 200 && c.G < 165;
        }
        bool bgIsTransparent = bg.A < 24;
        if (bgIsTransparent)
        {
            return c.A < 24;
        }
        int dr = c.R - bg.R, dg = c.G - bg.G, db = c.B - bg.B;
        int dist = dr * dr + dg * dg + db * db;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        bool close = bg.A > 24 && dist < 54 * 54;
        bool paper = c.R > 235 && c.G > 231 && c.B > 216 && max - min < 44;
        bool magenta = c.R > 204 && c.B > 204 && c.G < 145;
        return close || paper || magenta;
    }

    static void DespillMagenta(Bitmap bmp)
    {
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                Color c = bmp.GetPixel(x, y);
                if (c.A <= 18) continue;
                if (c.R > c.G + 42 && c.B > c.G + 42)
                {
                    int g = Math.Max((int)c.G, 24);
                    int r = Math.Max(g + 10, (c.R + g) / 2);
                    int b = Math.Max(g + 10, (c.B + g) / 2);
                    int a = c.R > 215 && c.B > 215 && c.G < 128 ? Math.Min((int)c.A, 170) : (int)c.A;
                    bmp.SetPixel(x, y, Color.FromArgb(a, r, g, b));
                }
            }
        }
    }

    static void KeepMainSubject(Bitmap bmp)
    {
        var comps = FindComponents(bmp);
        if (comps.Count == 0) return;
        int cx = bmp.Width / 2, cy = bmp.Height / 2;
        Component main = comps[0];
        double best = double.MinValue;
        foreach (var comp in comps)
        {
            double dx = comp.Cx - cx, dy = comp.Cy - cy;
            double score = comp.Area * 4.0 - Math.Sqrt(dx * dx + dy * dy) * 2.4;
            if (score > best) { best = score; main = comp; }
        }

        int mainW = Math.Max(1, main.MaxX - main.MinX + 1);
        int mainH = Math.Max(1, main.MaxY - main.MinY + 1);
        double limit = Math.Max(mainW, mainH) * 0.48;
        Rectangle core = Rectangle.FromLTRB(
            Math.Max(0, main.MinX - Math.Max(10, bmp.Width / 16)),
            Math.Max(0, main.MinY - Math.Max(12, bmp.Height / 16)),
            Math.Min(bmp.Width, main.MaxX + 1 + Math.Max(10, bmp.Width / 16)),
            Math.Min(bmp.Height, main.MaxY + 1 + Math.Max(12, bmp.Height / 16))
        );

        bool[] keep = new bool[bmp.Width * bmp.Height];
        foreach (var comp in comps)
        {
            var rect = Rectangle.FromLTRB(comp.MinX, comp.MinY, comp.MaxX + 1, comp.MaxY + 1);
            double dist = Math.Sqrt((comp.Cx - main.Cx) * (comp.Cx - main.Cx) + (comp.Cy - main.Cy) * (comp.Cy - main.Cy));
            bool near = dist < limit || core.IntersectsWith(rect);
            bool important = comp.Area > Math.Max(18, main.Area / 55);
            bool largeAttached = comp.Area > main.Area / 10 && dist < Math.Max(mainW, mainH) * 0.68;
            if (comp == main || (important && near) || largeAttached)
            {
                foreach (int idx in comp.Pixels) keep[idx] = true;
            }
        }

        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                int idx = y * bmp.Width + x;
                if (!keep[idx] && bmp.GetPixel(x, y).A > 0) bmp.SetPixel(x, y, Color.Transparent);
            }
        }
    }

    static List<Component> FindComponents(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        bool[] visited = new bool[w * h];
        var list = new List<Component>();
        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int start = y * w + x;
                if (visited[start]) continue;
                visited[start] = true;
                if (bmp.GetPixel(x, y).A <= 18) continue;
                var q = new Queue<int>();
                var pixels = new List<int>();
                q.Enqueue(start);
                int minX = x, minY = y, maxX = x, maxY = y;
                long sx = 0, sy = 0;
                while (q.Count > 0)
                {
                    int idx = q.Dequeue();
                    int px = idx % w, py = idx / w;
                    pixels.Add(idx); sx += px; sy += py;
                    if (px < minX) minX = px; if (py < minY) minY = py;
                    if (px > maxX) maxX = px; if (py > maxY) maxY = py;
                    TryVisit(bmp, px + 1, py, visited, q);
                    TryVisit(bmp, px - 1, py, visited, q);
                    TryVisit(bmp, px, py + 1, visited, q);
                    TryVisit(bmp, px, py - 1, visited, q);
                }
                if (pixels.Count < 10) continue;
                list.Add(new Component { Pixels = pixels.ToArray(), Area = pixels.Count, MinX = minX, MinY = minY, MaxX = maxX, MaxY = maxY, Cx = sx / (double)pixels.Count, Cy = sy / (double)pixels.Count });
            }
        }
        return list.OrderByDescending(c => c.Area).ToList();
    }

    static void TryVisit(Bitmap bmp, int x, int y, bool[] visited, Queue<int> q)
    {
        if (x < 0 || y < 0 || x >= bmp.Width || y >= bmp.Height) return;
        int idx = y * bmp.Width + x;
        if (visited[idx]) return;
        visited[idx] = true;
        if (bmp.GetPixel(x, y).A <= 18) return;
        q.Enqueue(idx);
    }

    static void NormalizeToIcon(Bitmap source, string dest, int outW, int outH)
    {
        Rectangle b = Bounds(source);
        using (var output = new Bitmap(outW, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            float pad = outW * 0.075f;
            float scale = Math.Min((outW - pad * 2) / Math.Max(1, b.Width), (outH - pad * 2) / Math.Max(1, b.Height));
            float dw = b.Width * scale, dh = b.Height * scale;
            float x = (outW - dw) / 2f;
            float y = outH * 0.91f - dh;
            if (y < pad) y = (outH - dh) / 2f;
            g.DrawImage(source, new RectangleF(x, y, dw, dh), b, GraphicsUnit.Pixel);
            SavePng(output, dest);
        }
    }

    static Rectangle Bounds(Bitmap bmp)
    {
        int minX = bmp.Width, minY = bmp.Height, maxX = -1, maxY = -1;
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                if (bmp.GetPixel(x, y).A <= 18) continue;
                minX = Math.Min(minX, x); minY = Math.Min(minY, y); maxX = Math.Max(maxX, x); maxY = Math.Max(maxY, y);
            }
        }
        if (maxX < minX || maxY < minY) return new Rectangle(0, 0, bmp.Width, bmp.Height);
        int ex = Math.Max(6, bmp.Width / 60), ey = Math.Max(6, bmp.Height / 60);
        return Rectangle.FromLTRB(Math.Max(0, minX - ex), Math.Max(0, minY - ey), Math.Min(bmp.Width, maxX + ex + 1), Math.Min(bmp.Height, maxY + ey + 1));
    }

    static void DrawFrame(Graphics g, Bitmap img, int x, int y, int w, int h, string anim, int f, int frames)
    {
        float phase = (float)Math.Sin((Math.PI * 2.0 * f) / frames);
        float sx = 0.83f, sy = 0.83f, dy = phase * h * -0.015f, rot = 0f;
        if (anim == "happy") { dy = -Math.Abs(phase) * h * 0.045f; sy = 0.81f + Math.Abs(phase) * 0.035f; rot = phase * 2.4f; }
        else if (anim == "sleep") { dy = h * 0.018f; sy = 0.78f; sx = 0.87f; }
        var state = g.Save();
        g.TranslateTransform(x + w / 2f, y + h / 2f + dy);
        g.RotateTransform(rot);
        g.DrawImage(img, new RectangleF(-w * sx / 2f, -h * sy / 2f, w * sx, h * sy));
        g.Restore(state);
    }

    static void SavePng(Bitmap bmp, string dest)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(dest));
        string tmp = dest + ".tmp-" + Guid.NewGuid().ToString("N") + ".png";
        bmp.Save(tmp, ImageFormat.Png);
        if (File.Exists(dest)) File.Delete(dest);
        File.Move(tmp, dest);
    }

    static void SetQuality(Graphics g)
    {
        g.SmoothingMode = SmoothingMode.HighQuality;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.CompositingQuality = CompositingQuality.HighQuality;
    }

    class Component
    {
        public int[] Pixels;
        public int Area;
        public int MinX, MinY, MaxX, MaxY;
        public double Cx, Cy;
    }
}
"@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing

function Backup-Assets {
  New-Item -ItemType Directory -Force -Path $PngBackupRoot | Out-Null
  New-Item -ItemType Directory -Force -Path $SpriteBackupRoot | Out-Null
  Get-ChildItem -LiteralPath $AdultPngRoot -File -Filter *.png | ForEach-Object {
    $dest = Join-Path $PngBackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) { Copy-Item -LiteralPath $_.FullName -Destination $dest }
  }
  Get-ChildItem -LiteralPath $AdultSpriteRoot -File -Filter *.png | ForEach-Object {
    $dest = Join-Path $SpriteBackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) { Copy-Item -LiteralPath $_.FullName -Destination $dest }
  }
}

$themes = @("leaf","drop","spark","flame","cloud","moon","stone","berry")
$childTypes = @("care","play","sleep","mystery")
$adultTypes = @("balanced","lovely","wild","wise","sleepy","gourmet","rare","neglect")
$targetPngRoot = if ($Apply) { $AdultPngRoot } else { Join-Path $PreviewRoot "png\adults" }
$targetSpriteRoot = if ($Apply) { $AdultSpriteRoot } else { Join-Path $PreviewRoot "spritesheets\adults" }

if ($Apply) { Backup-Assets }
New-Item -ItemType Directory -Force -Path $targetPngRoot | Out-Null
New-Item -ItemType Directory -Force -Path $targetSpriteRoot | Out-Null

$count = 0
foreach ($theme in $themes) {
  for ($rowIndex = 0; $rowIndex -lt $childTypes.Count; $rowIndex++) {
    $childType = $childTypes[$rowIndex]
    $sheet = if ($theme -eq "leaf") {
      Join-Path $SheetRoot "adults_leaf_$($childType)_8x1.png"
    } else {
      Join-Path $SheetRoot "adults_$($theme)_8x4.png"
    }
    $rows = if ($theme -eq "leaf") { 1 } else { 4 }
    $row = if ($theme -eq "leaf") { 0 } else { $rowIndex }
    $outputs = @()
    foreach ($adultType in $adultTypes) {
      $outputs += (Join-Path $targetPngRoot "$($theme)_$($childType)_adult_$adultType.png")
    }
    [CleanAdultExtractOps]::ExtractRow($sheet, $rows, $row, $outputs, 640, 640)
    foreach ($adultType in $adultTypes) {
      $id = "$($theme)_$($childType)_adult_$adultType"
      $base = Join-Path $targetPngRoot "$id.png"
      foreach ($anim in @("idle","happy","sleep")) {
        [CleanAdultExtractOps]::BuildSpriteSheet($base, (Join-Path $targetSpriteRoot "$($id)_$anim.png"), $anim)
      }
      $count += 1
    }
  }
}

Write-Output "clean_adults_extracted=$count"
Write-Output "source=assets/_ai_sheets"
Write-Output "apply=$Apply"
if ($Apply) {
  Write-Output "png_backup=$PngBackupRoot"
  Write-Output "sprite_backup=$SpriteBackupRoot"
} else {
  Write-Output "preview_root=$PreviewRoot"
}
