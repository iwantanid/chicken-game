param(
  [switch]$Apply
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = (Get-Location).Path
$AdultPngRoot = Join-Path $Root "assets\png\adults"
$AdultSpriteRoot = Join-Path $Root "assets\spritesheets\adults"
$PreviewRoot = Join-Path $Root "assets\tmp_adult_sanitize_preview"
$BackupStamp = "2026-05-09_adult_sanitize"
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

public static class AdultSanitizeOps
{
    public static void SanitizeAdult(string src, string dest, int outW, int outH)
    {
        bool isCloud = Path.GetFileName(src).StartsWith("cloud_", StringComparison.OrdinalIgnoreCase);
        using (var input = new Bitmap(src))
        using (var working = new Bitmap(input.Width, input.Height, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(working))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            g.DrawImage(input, 0, 0, input.Width, input.Height);

            RemoveEdgeBackground(working);
            DespillMagentaEdge(working);
            KeepMainSubjectCluster(working);
            BoostOpacity(working, isCloud ? 246 : 232);
            SaveNormalized(working, dest, outW, outH);
        }
    }

    public static void BuildSpriteSheet(string basePng, string dest, int frameW, int frameH, string anim, int frames)
    {
        using (var img = new Bitmap(basePng))
        using (var sheet = new Bitmap(frameW * frames, frameH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(sheet))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            for (int f = 0; f < frames; f++)
            {
                DrawAnimFrame(g, img, f * frameW, 0, frameW, frameH, anim, f, frames);
            }
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            sheet.Save(dest, ImageFormat.Png);
        }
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
            int x = idx % w;
            int y = idx / w;
            bmp.SetPixel(x, y, Color.Transparent);
            add(x + 1, y);
            add(x - 1, y);
            add(x, y + 1);
            add(x, y - 1);
        }
    }

    static Color AverageCorners(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        var pts = new [] { new Point(0, 0), new Point(w - 1, 0), new Point(0, h - 1), new Point(w - 1, h - 1) };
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
        if (c.A < 26) return true;
        int dr = c.R - bg.R, dg = c.G - bg.G, db = c.B - bg.B;
        int dist = dr * dr + dg * dg + db * db;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        bool closeCorner = bg.A > 26 && dist < 52 * 52;
        bool paperWhite = c.R > 235 && c.G > 231 && c.B > 216 && (max - min) < 42;
        bool magentaKey = c.R > 204 && c.B > 204 && c.G < 142;
        return closeCorner || paperWhite || magentaKey;
    }

    static void DespillMagentaEdge(Bitmap bmp)
    {
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                Color c = bmp.GetPixel(x, y);
                if (c.A <= 0) continue;
                if (c.R > c.G + 42 && c.B > c.G + 42)
                {
                    int g = Math.Max((int)c.G, 24);
                    int r = Math.Max(g + 10, (c.R + g) / 2);
                    int b = Math.Max(g + 10, (c.B + g) / 2);
                    int a = c.A;
                    if (c.R > 215 && c.B > 215 && c.G < 128) a = Math.Min(a, 180);
                    bmp.SetPixel(x, y, Color.FromArgb(a, r, g, b));
                }
            }
        }
    }

    static void BoostOpacity(Bitmap bmp, int targetAlpha)
    {
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                Color c = bmp.GetPixel(x, y);
                if (c.A <= 18) continue;
                int alpha = c.A < 70 ? Math.Min(210, c.A + 70) : Math.Max(c.A, targetAlpha);
                bmp.SetPixel(x, y, Color.FromArgb(Math.Min(255, alpha), c.R, c.G, c.B));
            }
        }
    }

    static void KeepMainSubjectCluster(Bitmap bmp)
    {
        var components = FindComponents(bmp);
        if (components.Count == 0) return;
        int centerX = bmp.Width / 2;
        int centerY = bmp.Height / 2;
        Component main = components[0];
        double best = double.MinValue;
        foreach (var comp in components)
        {
            double dx = comp.Cx - centerX;
            double dy = comp.Cy - centerY;
            double score = comp.Area * 3.0 - Math.Sqrt(dx * dx + dy * dy) * 1.3;
            if (score > best)
            {
                best = score;
                main = comp;
            }
        }

        int mainW = Math.Max(1, main.MaxX - main.MinX + 1);
        int mainH = Math.Max(1, main.MaxY - main.MinY + 1);
        double nearLimit = Math.Max(mainW, mainH) * 0.78;
        Rectangle keepRect = Rectangle.FromLTRB(
            Math.Max(0, main.MinX - Math.Max(28, bmp.Width / 11)),
            Math.Max(0, main.MinY - Math.Max(28, bmp.Height / 11)),
            Math.Min(bmp.Width, main.MaxX + 1 + Math.Max(28, bmp.Width / 11)),
            Math.Min(bmp.Height, main.MaxY + 1 + Math.Max(28, bmp.Height / 11))
        );

        bool[] keep = new bool[bmp.Width * bmp.Height];
        foreach (var comp in components)
        {
            var bounds = Rectangle.FromLTRB(comp.MinX, comp.MinY, comp.MaxX + 1, comp.MaxY + 1);
            double dist = Math.Sqrt((comp.Cx - main.Cx) * (comp.Cx - main.Cx) + (comp.Cy - main.Cy) * (comp.Cy - main.Cy));
            bool decorativeNearMain = comp.Area >= Math.Max(16, main.Area / 140) && (dist < nearLimit || keepRect.IntersectsWith(bounds));
            bool largeRelated = comp.Area >= main.Area / 18 && dist < Math.Max(mainW, mainH) * 1.05;
            if (comp == main || decorativeNearMain || largeRelated)
            {
                foreach (int idx in comp.Pixels) keep[idx] = true;
            }
        }

        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                int idx = y * bmp.Width + x;
                if (!keep[idx] && bmp.GetPixel(x, y).A > 0)
                {
                    bmp.SetPixel(x, y, Color.Transparent);
                }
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
                long sumX = 0, sumY = 0;
                while (q.Count > 0)
                {
                    int idx = q.Dequeue();
                    int px = idx % w, py = idx / w;
                    pixels.Add(idx);
                    sumX += px; sumY += py;
                    if (px < minX) minX = px;
                    if (py < minY) minY = py;
                    if (px > maxX) maxX = px;
                    if (py > maxY) maxY = py;
                    TryVisit(bmp, px + 1, py, visited, q);
                    TryVisit(bmp, px - 1, py, visited, q);
                    TryVisit(bmp, px, py + 1, visited, q);
                    TryVisit(bmp, px, py - 1, visited, q);
                }
                if (pixels.Count < 10) continue;
                list.Add(new Component {
                    Pixels = pixels.ToArray(),
                    Area = pixels.Count,
                    MinX = minX,
                    MinY = minY,
                    MaxX = maxX,
                    MaxY = maxY,
                    Cx = sumX / (double)pixels.Count,
                    Cy = sumY / (double)pixels.Count
                });
            }
        }
        return list.OrderByDescending(c => c.Area).ToList();
    }

    static void TryVisit(Bitmap bmp, int x, int y, bool[] visited, Queue<int> q)
    {
        int w = bmp.Width, h = bmp.Height;
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        int idx = y * w + x;
        if (visited[idx]) return;
        visited[idx] = true;
        if (bmp.GetPixel(x, y).A <= 18) return;
        q.Enqueue(idx);
    }

    static void SaveNormalized(Bitmap source, string dest, int outW, int outH)
    {
        Rectangle bounds = FindContentBounds(source);
        using (var output = new Bitmap(outW, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            float pad = outW * 0.07f;
            float scale = Math.Min((outW - pad * 2) / Math.Max(1, bounds.Width), (outH - pad * 2) / Math.Max(1, bounds.Height));
            float dw = bounds.Width * scale;
            float dh = bounds.Height * scale;
            var dst = new RectangleF((outW - dw) / 2f, (outH - dh) / 2f + outH * 0.012f, dw, dh);
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            g.DrawImage(source, dst, bounds, GraphicsUnit.Pixel);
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
                if (bmp.GetPixel(x, y).A <= 18) continue;
                minX = Math.Min(minX, x);
                minY = Math.Min(minY, y);
                maxX = Math.Max(maxX, x);
                maxY = Math.Max(maxY, y);
            }
        }
        if (maxX < minX || maxY < minY) return new Rectangle(0, 0, bmp.Width, bmp.Height);
        int expandX = Math.Max(8, bmp.Width / 58);
        int expandY = Math.Max(8, bmp.Height / 58);
        return Rectangle.FromLTRB(
            Math.Max(0, minX - expandX),
            Math.Max(0, minY - expandY),
            Math.Min(bmp.Width, maxX + expandX + 1),
            Math.Min(bmp.Height, maxY + expandY + 1)
        );
    }

    static void DrawAnimFrame(Graphics g, Bitmap img, int x, int y, int w, int h, string anim, int f, int frames)
    {
        float phase = (float)Math.Sin((Math.PI * 2.0 * f) / frames);
        float scaleX = 0.83f, scaleY = 0.83f;
        float dy = phase * h * -0.015f;
        float rot = 0f;
        if (anim == "happy") { dy = -Math.Abs(phase) * h * 0.045f; scaleY = 0.81f + Math.Abs(phase) * 0.035f; rot = phase * 2.4f; }
        else if (anim == "sleep") { dy = h * 0.018f; scaleY = 0.78f; scaleX = 0.87f; }
        var state = g.Save();
        g.TranslateTransform(x + w / 2f, y + h / 2f + dy);
        g.RotateTransform(rot);
        g.DrawImage(img, new RectangleF(-w * scaleX / 2f, -h * scaleY / 2f, w * scaleX, h * scaleY));
        g.Restore(state);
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

$targetPngRoot = if ($Apply) { $AdultPngRoot } else { Join-Path $PreviewRoot "png\adults" }
$targetSpriteRoot = if ($Apply) { $AdultSpriteRoot } else { Join-Path $PreviewRoot "spritesheets\adults" }

if ($Apply) { Backup-Assets }
New-Item -ItemType Directory -Force -Path $targetPngRoot | Out-Null
New-Item -ItemType Directory -Force -Path $targetSpriteRoot | Out-Null

$sourceFiles = Get-ChildItem -LiteralPath $AdultPngRoot -File -Filter *.png | Where-Object { $_.DirectoryName -notlike "*backup_*" } | Sort-Object Name
$count = 0
foreach ($file in $sourceFiles) {
  $out = Join-Path $targetPngRoot $file.Name
  [AdultSanitizeOps]::SanitizeAdult($file.FullName, $out, 640, 640)
  $id = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
  foreach ($anim in @("idle", "happy", "sleep")) {
    $sprite = Join-Path $targetSpriteRoot "$($id)_$anim.png"
    [AdultSanitizeOps]::BuildSpriteSheet($out, $sprite, 360, 360, $anim, 4)
  }
  $count += 1
}

Write-Output "adult_assets_sanitized=$count"
Write-Output "apply=$Apply"
if ($Apply) {
  Write-Output "png_backup=$PngBackupRoot"
  Write-Output "sprite_backup=$SpriteBackupRoot"
} else {
  Write-Output "preview_root=$PreviewRoot"
}
