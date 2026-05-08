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
$BackupRoot = Join-Path $AdultPngRoot "backup_recrop_from_ai_sheets_2026-04-21"
$PreviewRoot = Join-Path $AssetRoot "tmp_recrop_preview"
$PreviewAdultPngRoot = Join-Path $PreviewRoot "png\adults"
$PreviewAdultSpriteRoot = Join-Path $PreviewRoot "spritesheets\adults"

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;

public static class AdultRecropOps
{
    public static void ExtractAdultRow(string src, int rows, int row, string[] outputs, int outW, int outH, bool preferMoreTop)
    {
        using (var sheet = new Bitmap(src))
        {
            float cellH = sheet.Height / (float)rows;
            float insetY = rows == 1 ? cellH * 0.018f : cellH * 0.10f;
            var srcRect = new RectangleF(0, row * cellH + insetY, sheet.Width, cellH - insetY * 2);

            using (var sourceCell = new Bitmap((int)Math.Ceiling(srcRect.Width), (int)Math.Ceiling(srcRect.Height), PixelFormat.Format32bppArgb))
            using (var g = Graphics.FromImage(sourceCell))
            {
                SetQuality(g);
                g.Clear(Color.Transparent);
                g.DrawImage(sheet, new RectangleF(0, 0, sourceCell.Width, sourceCell.Height), srcRect, GraphicsUnit.Pixel);
                float slotH = sourceCell.Height;
                float trimTop = rows == 1 ? slotH * 0.04f : slotH * 0.08f;
                float trimBottom = rows == 1 ? slotH * 0.08f : slotH * 0.12f;
                if (preferMoreTop) trimTop = Math.Max(trimTop, slotH * 0.12f);
                int[] centers = EstimateCentersFromDensity(sourceCell, outputs.Length, 0.82f);
                for (int col = 0; col < outputs.Length; col++)
                {
                    float prevGap = col == 0 ? (centers[1] - centers[0]) : (centers[col] - centers[col - 1]);
                    float nextGap = col == outputs.Length - 1 ? (centers[col] - centers[col - 1]) : (centers[col + 1] - centers[col]);
                    int left = Math.Max(0, (int)Math.Floor(centers[col] - prevGap * 0.52f));
                    int right = Math.Min(sourceCell.Width, (int)Math.Ceiling(centers[col] + nextGap * 0.52f));
                    RectangleF slotRect = new RectangleF(
                        left,
                        trimTop,
                        Math.Max(8, right - left),
                        slotH - trimTop - trimBottom
                    );
                    using (var sliceOriginal = new Bitmap((int)Math.Ceiling(slotRect.Width), (int)Math.Ceiling(slotRect.Height), PixelFormat.Format32bppArgb))
                    using (var sg = Graphics.FromImage(sliceOriginal))
                    using (var slice = new Bitmap(sliceOriginal.Width, sliceOriginal.Height, PixelFormat.Format32bppArgb))
                    using (var pg = Graphics.FromImage(slice))
                    {
                        SetQuality(sg);
                        sg.Clear(Color.Transparent);
                        sg.DrawImage(sourceCell, new RectangleF(0, 0, sliceOriginal.Width, sliceOriginal.Height), slotRect, GraphicsUnit.Pixel);

                        SetQuality(pg);
                        pg.Clear(Color.Transparent);
                        pg.DrawImage(sliceOriginal, 0, 0, sliceOriginal.Width, sliceOriginal.Height);

                        RemoveEdgeBackground(slice);
                        RestoreInteriorHoles(slice, sliceOriginal);
                        SaveTrimmed(slice, outputs[col], outW, outH, 0.06f, preferMoreTop);
                    }
                }
            }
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

    static void SaveTrimmed(Bitmap source, string dest, int outW, int outH, float padRatio, bool preferMoreTop)
    {
        Rectangle bounds = FindContentBounds(source, preferMoreTop);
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

    static Rectangle FindContentBounds(Bitmap bmp, bool preferMoreTop)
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

        int expandX = Math.Max(8, bmp.Width / 52);
        int expandTop = Math.Max(8, bmp.Height / 52);
        int expandBottom = Math.Max(12, bmp.Height / 42);
        if (preferMoreTop) expandTop = Math.Max(expandTop, bmp.Height / 34);
        minX = Math.Max(0, minX - expandX);
        minY = Math.Max(0, minY - expandTop);
        maxX = Math.Min(bmp.Width - 1, maxX + expandX);
        maxY = Math.Min(bmp.Height - 1, maxY + expandBottom);
        return Rectangle.FromLTRB(minX, minY, maxX + 1, maxY + 1);
    }

    static void SetQuality(Graphics g)
    {
        g.SmoothingMode = SmoothingMode.HighQuality;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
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

    static int[] EstimateCentersFromDensity(Bitmap bmp, int expectedCount, float scanHeightRatio)
    {
        int w = bmp.Width, h = bmp.Height;
        int scanH = Math.Max(8, (int)Math.Floor(h * scanHeightRatio));
        Color c1 = bmp.GetPixel(2, 2);
        Color c2 = bmp.GetPixel(w - 3, 2);
        Color c3 = bmp.GetPixel(2, Math.Min(scanH - 1, h - 3));
        Color c4 = bmp.GetPixel(w - 3, Math.Min(scanH - 1, h - 3));
        int br = (c1.R + c2.R + c3.R + c4.R) / 4;
        int bg = (c1.G + c2.G + c3.G + c4.G) / 4;
        int bb = (c1.B + c2.B + c3.B + c4.B) / 4;

        int[] counts = new int[w];
        for (int x = 0; x < w; x++)
        {
            int count = 0;
            for (int y = 0; y < scanH; y++)
            {
                Color c = bmp.GetPixel(x, y);
                if (IsLikelySubject(c, br, bg, bb)) count++;
            }
            counts[x] = count;
        }

        int[] smooth = new int[w];
        int radius = Math.Max(3, w / 160);
        for (int x = 0; x < w; x++)
        {
            int sum = 0;
            int n = 0;
            for (int dx = -radius; dx <= radius; dx++)
            {
                int nx = x + dx;
                if (nx < 0 || nx >= w) continue;
                sum += counts[nx];
                n++;
            }
            smooth[x] = sum / Math.Max(1, n);
        }

        int[] centers = new int[expectedCount];
        float slotW = w / (float)expectedCount;
        for (int i = 0; i < expectedCount; i++)
        {
            int nominal = (int)Math.Round((i + 0.5f) * slotW);
            int search = (int)Math.Round(slotW * 0.28f);
            int start = Math.Max(0, nominal - search);
            int end = Math.Min(w - 1, nominal + search);
            int bestX = nominal;
            int best = int.MinValue;
            for (int x = start; x <= end; x++)
            {
                if (smooth[x] > best)
                {
                    best = smooth[x];
                    bestX = x;
                }
            }
            centers[i] = bestX;
        }
        return centers;
    }

    static void RestoreInteriorHoles(Bitmap processed, Bitmap original)
    {
        int w = processed.Width, h = processed.Height;
        bool[] edgeConnected = new bool[w * h];
        var q = new Queue<int>();
        Action<int,int> add = (px, py) =>
        {
            if (px < 0 || py < 0 || px >= w || py >= h) return;
            int idx = py * w + px;
            if (edgeConnected[idx]) return;
            if (processed.GetPixel(px, py).A > 18) return;
            edgeConnected[idx] = true;
            q.Enqueue(idx);
        };
        for (int x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
        for (int y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
        while (q.Count > 0)
        {
            int idx = q.Dequeue();
            int px = idx % w;
            int py = idx / w;
            add(px + 1, py);
            add(px - 1, py);
            add(px, py + 1);
            add(px, py - 1);
        }

        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int idx = y * w + x;
                if (!edgeConnected[idx] && processed.GetPixel(x, y).A <= 18)
                {
                    processed.SetPixel(x, y, original.GetPixel(x, y));
                }
            }
        }
    }

    static void SuppressBottomBand(Bitmap bmp, float ratio)
    {
        int h = bmp.Height;
        int cut = (int)Math.Floor(h * (1.0f - ratio));
        for (int y = cut; y < h; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                bmp.SetPixel(x, y, Color.Transparent);
            }
        }
    }

    static void ExtractSubjectsByColumns(Bitmap sourceBmp, Bitmap analysisBmp, string[] outputs, int outW, int outH, bool preferMoreTop)
    {
        int w = sourceBmp.Width, h = sourceBmp.Height;
        var components = FindComponents(analysisBmp);
        if (components.Count == 0) return;

        float minSpacing = w / (float)(outputs.Length * 2.35f);
        var anchors = new List<ComponentInfo>();
        foreach (var comp in components.OrderByDescending(c => c.Area))
        {
            bool tooClose = false;
            foreach (var anchor in anchors)
            {
                if (Math.Abs(anchor.Cx - comp.Cx) < minSpacing)
                {
                    tooClose = true;
                    break;
                }
            }
            if (tooClose) continue;
            anchors.Add(comp);
            if (anchors.Count == outputs.Length) break;
        }

        if (anchors.Count < outputs.Length)
        {
            foreach (var comp in components.OrderBy(c => c.Cx))
            {
                bool exists = anchors.Any(a => Math.Abs(a.Cx - comp.Cx) < minSpacing * 0.6f);
                if (exists) continue;
                anchors.Add(comp);
                if (anchors.Count == outputs.Length) break;
            }
        }
        anchors = anchors.OrderBy(a => a.Cx).Take(outputs.Length).ToList();
        if (anchors.Count != outputs.Length) throw new Exception("Could not identify 8 adult subjects in row.");

        for (int i = 0; i < outputs.Length; i++)
        {
            float prevGap = i == 0 ? (anchors[1].Cx - anchors[0].Cx) : (anchors[i].Cx - anchors[i - 1].Cx);
            float nextGap = i == outputs.Length - 1 ? (anchors[i].Cx - anchors[i - 1].Cx) : (anchors[i + 1].Cx - anchors[i].Cx);
            int left = Math.Max(0, (int)Math.Floor(anchors[i].Cx - prevGap * 0.46f));
            int right = Math.Min(w, (int)Math.Ceiling(anchors[i].Cx + nextGap * 0.46f));
            int sliceW = Math.Max(8, right - left);
            using (var slice = new Bitmap(sliceW, h, PixelFormat.Format32bppArgb))
            using (var sliceOriginal = new Bitmap(sliceW, h, PixelFormat.Format32bppArgb))
            {
                using (var g = Graphics.FromImage(sliceOriginal))
                {
                    SetQuality(g);
                    g.Clear(Color.Transparent);
                    g.DrawImage(sourceBmp, new RectangleF(0, 0, sliceW, h), new RectangleF(left, 0, sliceW, h), GraphicsUnit.Pixel);
                }
                using (var g = Graphics.FromImage(slice))
                {
                    SetQuality(g);
                    g.Clear(Color.Transparent);
                    g.DrawImage(sliceOriginal, 0, 0, sliceW, h);
                }
                RemoveEdgeBackground(slice);
                RestoreInteriorHoles(slice, sliceOriginal);
                FocusMainSubject(slice);
                SaveTrimmed(slice, outputs[i], outW, outH, 0.055f, preferMoreTop);
            }
        }
    }

    static void FocusMainSubject(Bitmap bmp)
    {
        var components = FindComponents(bmp);
        if (components.Count == 0) return;
        int centerX = bmp.Width / 2;
        int centerY = bmp.Height / 2;
        ComponentInfo main = components[0];
        float bestScore = float.MinValue;
        foreach (var comp in components)
        {
            float dist = Distance(comp.Cx, comp.Cy, centerX, centerY);
            float score = comp.Area * 4f - dist;
            if (score > bestScore)
            {
                bestScore = score;
                main = comp;
            }
        }

        Rectangle keepRect = Rectangle.FromLTRB(
            Math.Max(0, main.Bounds.Left - Math.Max(12, bmp.Width / 10)),
            Math.Max(0, main.Bounds.Top - Math.Max(14, bmp.Height / 10)),
            Math.Min(bmp.Width, main.Bounds.Right + Math.Max(12, bmp.Width / 10)),
            Math.Min(bmp.Height, main.Bounds.Bottom + Math.Max(16, bmp.Height / 8))
        );

        var keep = new HashSet<int>();
        foreach (var comp in components)
        {
            bool overlapsMain = keepRect.IntersectsWith(comp.Bounds);
            bool nearMain = Distance(comp.Cx, comp.Cy, main.Cx, main.Cy) < Math.Max(main.Bounds.Width, main.Bounds.Height) * 0.52f;
            bool meaningful = comp.Area >= Math.Max(18, main.Area / 80);
            if (comp == main || (meaningful && (overlapsMain || nearMain)))
            {
                foreach (int idx in comp.Pixels) keep.Add(idx);
            }
        }

        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                int idx = y * bmp.Width + x;
                if (!keep.Contains(idx)) bmp.SetPixel(x, y, Color.Transparent);
            }
        }
    }

    static List<ComponentInfo> FindComponents(Bitmap bmp)
    {
        int w = bmp.Width, h = bmp.Height;
        bool[] visited = new bool[w * h];
        var components = new List<ComponentInfo>();
        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int start = y * w + x;
                if (visited[start]) continue;
                if (bmp.GetPixel(x, y).A <= 18)
                {
                    visited[start] = true;
                    continue;
                }

                var q = new Queue<int>();
                var pixels = new List<int>();
                visited[start] = true;
                q.Enqueue(start);
                int minX = x, minY = y, maxX = x, maxY = y;
                long sumX = 0, sumY = 0;

                while (q.Count > 0)
                {
                    int idx = q.Dequeue();
                    int px = idx % w;
                    int py = idx / w;
                    pixels.Add(idx);
                    sumX += px;
                    sumY += py;
                    if (px < minX) minX = px;
                    if (py < minY) minY = py;
                    if (px > maxX) maxX = px;
                    if (py > maxY) maxY = py;

                    TryVisit(bmp, w, h, px + 1, py, visited, q);
                    TryVisit(bmp, w, h, px - 1, py, visited, q);
                    TryVisit(bmp, w, h, px, py + 1, visited, q);
                    TryVisit(bmp, w, h, px, py - 1, visited, q);
                }

                if (pixels.Count < 12) continue;
                components.Add(new ComponentInfo
                {
                    Pixels = pixels,
                    Bounds = Rectangle.FromLTRB(minX, minY, maxX + 1, maxY + 1),
                    Cx = (float)sumX / pixels.Count,
                    Cy = (float)sumY / pixels.Count,
                    Area = pixels.Count
                });
            }
        }
        return components;
    }

    static void TryVisit(Bitmap bmp, int w, int h, int px, int py, bool[] visited, Queue<int> q)
    {
        if (px < 0 || py < 0 || px >= w || py >= h) return;
        int idx = py * w + px;
        if (visited[idx]) return;
        visited[idx] = true;
        if (bmp.GetPixel(px, py).A <= 18) return;
        q.Enqueue(idx);
    }

    static float Distance(float ax, float ay, float bx, float by)
    {
        float dx = ax - bx;
        float dy = ay - by;
        return (float)Math.Sqrt(dx * dx + dy * dy);
    }

    static bool LooksLikeBg(Color c, int br, int bg, int bb)
    {
        if (c.A < 20) return true;
        int dr = c.R - br, dg = c.G - bg, db = c.B - bb;
        int dist = dr * dr + dg * dg + db * db;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        bool closeCorner = dist < 40 * 40;
        bool nearPaper = c.R > 244 && c.G > 240 && c.B > 232 && (max - min) < 26;
        return closeCorner || nearPaper;
    }

    static bool IsLikelySubject(Color c, int br, int bg, int bb)
    {
        int dr = c.R - br, dg = c.G - bg, db = c.B - bb;
        int dist = dr * dr + dg * dg + db * db;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        int brightness = (c.R + c.G + c.B) / 3;
        return dist > 18 * 18 || (max - min) > 10 || brightness < 245;
    }

    class ComponentInfo
    {
        public List<int> Pixels;
        public Rectangle Bounds;
        public float Cx;
        public float Cy;
        public int Area;
    }

    static void DrawAnimFrame(Graphics g, Bitmap img, int x, int y, int w, int h, string anim, int f, int frames)
    {
        float phase = (float)Math.Sin((Math.PI * 2.0 * f) / frames);
        float scaleX = 0.82f;
        float scaleY = 0.82f;
        float dx = 0;
        float dy = phase * h * -0.018f;
        float rot = 0;

        if (anim == "happy") { dy = -Math.Abs(phase) * h * 0.055f; scaleY = 0.80f + Math.Abs(phase) * 0.04f; rot = phase * 3.0f; }
        else if (anim == "sleep") { dy = h * 0.015f; scaleY = 0.76f; scaleX = 0.86f; }

        var state = g.Save();
        g.TranslateTransform(x + w / 2f + dx, y + h / 2f + dy);
        g.RotateTransform(rot);
        var dst = new RectangleF(-w * scaleX / 2f, -h * scaleY / 2f, w * scaleX, h * scaleY);
        g.DrawImage(img, dst);
        g.Restore(state);

        if (anim == "happy") DrawSparkles(g, x, y, w, h, f);
        if (anim == "sleep") DrawZ(g, x, y, w, h, f);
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

    static void DrawZ(Graphics g, int x, int y, int w, int h, int f)
    {
        using (var font = new Font("Arial", w * 0.09f, FontStyle.Bold, GraphicsUnit.Pixel))
        using (var b = new SolidBrush(Color.FromArgb(220, 96, 93, 170)))
        {
            g.DrawString("Z", font, b, x + w * (0.70f + f * 0.01f), y + h * (0.22f - f * 0.02f));
        }
    }
}
"@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing

function Backup-Adults {
  New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
  Get-ChildItem -LiteralPath $AdultPngRoot -File -Filter *.png | ForEach-Object {
    $dest = Join-Path $BackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) {
      Copy-Item -LiteralPath $_.FullName -Destination $dest
    }
  }
}

function Rebuild-AdultSpriteSheet($BasePng, $Id) {
  foreach ($anim in @("idle","happy","sleep")) {
    $dest = Join-Path $Script:TargetAdultSpriteRoot "$($Id)_$anim.png"
    [AdultRecropOps]::BuildSpriteSheet($BasePng, $dest, 360, 360, $anim, 4)
  }
}

$themes = @("leaf","drop","spark","flame","cloud","moon","stone","berry")
$childTypes = @("care","play","sleep","mystery")
$adultTypes = @("balanced","lovely","wild","wise","sleepy","gourmet","rare","neglect")

$Script:TargetAdultPngRoot = if ($Apply) { $AdultPngRoot } else { $PreviewAdultPngRoot }
$Script:TargetAdultSpriteRoot = if ($Apply) { $AdultSpriteRoot } else { $PreviewAdultSpriteRoot }

if ($Apply) {
  Backup-Adults
}
New-Item -ItemType Directory -Force -Path $Script:TargetAdultPngRoot | Out-Null
New-Item -ItemType Directory -Force -Path $Script:TargetAdultSpriteRoot | Out-Null

$count = 0
foreach ($theme in $themes) {
  for ($r = 0; $r -lt $childTypes.Count; $r++) {
    $childType = $childTypes[$r]
    $sheet = if ($theme -eq "leaf") {
      Join-Path $SheetRoot "adults_leaf_$($childType)_8x1.png"
    } else {
      Join-Path $SheetRoot "adults_$($theme)_8x4.png"
    }
    $rows = if ($theme -eq "leaf") { 1 } else { 4 }
    $row = if ($theme -eq "leaf") { 0 } else { $r }
    $outputs = @()
    foreach ($adultType in $adultTypes) {
      $id = "$($theme)_$($childType)_adult_$adultType"
      $outputs += (Join-Path $Script:TargetAdultPngRoot "$id.png")
    }
    $preferMoreTop = $theme -eq "flame"
    [AdultRecropOps]::ExtractAdultRow($sheet, $rows, $row, $outputs, 640, 640, $preferMoreTop)
    foreach ($adultType in $adultTypes) {
      $id = "$($theme)_$($childType)_adult_$adultType"
      $dest = Join-Path $Script:TargetAdultPngRoot "$id.png"
      Rebuild-AdultSpriteSheet $dest $id
      $count += 1
    }
  }
}

Write-Output "recropped_adults=$count"
Write-Output "apply=$Apply"
Write-Output "target_png_root=$Script:TargetAdultPngRoot"
if ($Apply) { Write-Output "backup=$BackupRoot" }
