param(
  [Parameter(Mandatory=$true)][string]$CareSheet,
  [Parameter(Mandatory=$true)][string]$PlaySheet,
  [Parameter(Mandatory=$true)][string]$SleepSheet,
  [Parameter(Mandatory=$true)][string]$MysterySheet,
  [switch]$Apply
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = (Get-Location).Path
$AssetRoot = Join-Path $Root "assets"
$SheetRoot = Join-Path $AssetRoot "_ai_sheets"
$AdultPngRoot = Join-Path $AssetRoot "png\adults"
$AdultSpriteRoot = Join-Path $AssetRoot "spritesheets\adults"
$PreviewRoot = Join-Path $AssetRoot "tmp_leaf_adult_import_preview"

$BackupStamp = "2026-05-09_leaf_redraw"
$SheetBackupRoot = Join-Path $SheetRoot "backup_$BackupStamp"
$PngBackupRoot = Join-Path $AdultPngRoot "backup_$BackupStamp"
$SpriteBackupRoot = Join-Path $AdultSpriteRoot "backup_$BackupStamp"

$code = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class LeafAdultImportOps
{
    const int Slots = 8;
    const int SheetW = 2048;
    const int SheetH = 320;
    const int CellW = SheetW / Slots;
    const int CellH = SheetH;

    public static void NormalizeSheet(string src, string dest)
    {
        using (var input = new Bitmap(src))
        using (var keyed = new Bitmap(input.Width, input.Height, PixelFormat.Format32bppArgb))
        using (var output = new Bitmap(SheetW, SheetH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            using (var kg = Graphics.FromImage(keyed))
            {
                SetQuality(kg);
                kg.Clear(Color.Transparent);
                kg.DrawImage(input, 0, 0, input.Width, input.Height);
            }
            ChromaToAlpha(keyed);
            int[] centers = EstimateCenters(keyed, Slots);
            SetQuality(g);
            g.Clear(Color.Transparent);

            for (int i = 0; i < Slots; i++)
            {
                float left;
                float right;
                if (i == 0)
                {
                    float gap = centers[1] - centers[0];
                    left = Math.Max(0, centers[0] - gap * 0.52f);
                }
                else
                {
                    left = (centers[i - 1] + centers[i]) / 2f;
                }
                if (i == Slots - 1)
                {
                    float gap = centers[i] - centers[i - 1];
                    right = Math.Min(keyed.Width, centers[i] + gap * 0.52f);
                }
                else
                {
                    right = (centers[i] + centers[i + 1]) / 2f;
                }

                var srcSlot = new RectangleF(left, 0, Math.Max(8, right - left), keyed.Height);
                using (var slot = CopySlot(keyed, srcSlot))
                {
                    FocusMainSubject(slot);
                    Rectangle bounds = FindAlphaBounds(slot);
                    float padX = CellW * 0.09f;
                    float padY = CellH * 0.08f;
                    float scale = Math.Min((CellW - padX * 2) / bounds.Width, (CellH - padY * 2) / bounds.Height);
                    float dw = bounds.Width * scale;
                    float dh = bounds.Height * scale;
                    float dx = i * CellW + (CellW - dw) / 2f;
                    float dy = (CellH - dh) / 2f + CellH * 0.02f;
                    var dst = new RectangleF(dx, dy, dw, dh);
                    g.DrawImage(slot, dst, bounds, GraphicsUnit.Pixel);
                }
            }

            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            output.Save(dest, ImageFormat.Png);
        }
    }

    static int[] EstimateCenters(Bitmap bmp, int expected)
    {
        int w = bmp.Width;
        int h = bmp.Height;
        int[] counts = new int[w];
        for (int x = 0; x < w; x++)
        {
            int count = 0;
            for (int y = 0; y < h; y++)
            {
                if (bmp.GetPixel(x, y).A > 18) count++;
            }
            counts[x] = count;
        }

        int radius = Math.Max(5, w / 180);
        int[] smooth = new int[w];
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

        int[] centers = new int[expected];
        float nominalW = w / (float)expected;
        for (int i = 0; i < expected; i++)
        {
            int nominal = (int)Math.Round((i + 0.5f) * nominalW);
            int search = (int)Math.Round(nominalW * 0.38f);
            int start = Math.Max(0, nominal - search);
            int end = Math.Min(w - 1, nominal + search);
            int bestX = nominal;
            int bestScore = int.MinValue;
            for (int x = start; x <= end; x++)
            {
                if (smooth[x] > bestScore)
                {
                    bestScore = smooth[x];
                    bestX = x;
                }
            }
            centers[i] = bestX;
        }
        return centers;
    }

    static void FocusMainSubject(Bitmap bmp)
    {
        var components = FindComponents(bmp);
        if (components.Length == 0) return;
        int centerX = bmp.Width / 2;
        int centerY = bmp.Height / 2;
        Component main = components[0];
        double best = double.MinValue;
        foreach (var comp in components)
        {
            double dx = comp.Cx - centerX;
            double dy = comp.Cy - centerY;
            double score = comp.Area * 3.0 - Math.Sqrt(dx * dx + dy * dy) * 2.0;
            if (score > best)
            {
                best = score;
                main = comp;
            }
        }

        Rectangle keepRect = Rectangle.FromLTRB(
            Math.Max(0, main.MinX - Math.Max(18, bmp.Width / 10)),
            Math.Max(0, main.MinY - Math.Max(22, bmp.Height / 9)),
            Math.Min(bmp.Width, main.MaxX + 1 + Math.Max(18, bmp.Width / 10)),
            Math.Min(bmp.Height, main.MaxY + 1 + Math.Max(22, bmp.Height / 9))
        );

        bool[] keep = new bool[bmp.Width * bmp.Height];
        foreach (var comp in components)
        {
            bool inKeepRect = keepRect.IntersectsWith(Rectangle.FromLTRB(comp.MinX, comp.MinY, comp.MaxX + 1, comp.MaxY + 1));
            double dist = Math.Sqrt((comp.Cx - main.Cx) * (comp.Cx - main.Cx) + (comp.Cy - main.Cy) * (comp.Cy - main.Cy));
            bool nearMain = dist < Math.Max(main.MaxX - main.MinX, main.MaxY - main.MinY) * 0.54;
            bool meaningful = comp.Area > Math.Max(20, main.Area / 70);
            if (comp == main || (meaningful && (inKeepRect || nearMain)))
            {
                foreach (int idx in comp.Pixels) keep[idx] = true;
            }
        }

        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                int idx = y * bmp.Width + x;
                if (bmp.GetPixel(x, y).A > 18 && !keep[idx])
                {
                    bmp.SetPixel(x, y, Color.Transparent);
                }
            }
        }
    }

    static Component[] FindComponents(Bitmap bmp)
    {
        int w = bmp.Width;
        int h = bmp.Height;
        bool[] visited = new bool[w * h];
        var list = new System.Collections.Generic.List<Component>();
        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int start = y * w + x;
                if (visited[start]) continue;
                visited[start] = true;
                if (bmp.GetPixel(x, y).A <= 18) continue;

                var q = new System.Collections.Generic.Queue<int>();
                var pixels = new System.Collections.Generic.List<int>();
                q.Enqueue(start);
                int minX = x, minY = y, maxX = x, maxY = y;
                long sumX = 0;
                long sumY = 0;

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
                    TryVisit(bmp, px + 1, py, visited, q);
                    TryVisit(bmp, px - 1, py, visited, q);
                    TryVisit(bmp, px, py + 1, visited, q);
                    TryVisit(bmp, px, py - 1, visited, q);
                }

                if (pixels.Count < 12) continue;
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
        list.Sort((a, b) => b.Area.CompareTo(a.Area));
        return list.ToArray();
    }

    static void TryVisit(Bitmap bmp, int x, int y, bool[] visited, System.Collections.Generic.Queue<int> q)
    {
        int w = bmp.Width;
        int h = bmp.Height;
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        int idx = y * w + x;
        if (visited[idx]) return;
        visited[idx] = true;
        if (bmp.GetPixel(x, y).A <= 18) return;
        q.Enqueue(idx);
    }

    class Component
    {
        public int[] Pixels;
        public int Area;
        public int MinX;
        public int MinY;
        public int MaxX;
        public int MaxY;
        public double Cx;
        public double Cy;
    }

    public static void ExtractAdults(string normalizedSheet, string[] outputs)
    {
        using (var sheet = new Bitmap(normalizedSheet))
        {
            for (int i = 0; i < Slots; i++)
            {
                var srcSlot = new RectangleF(i * CellW, 0, CellW, CellH);
                using (var slot = CopySlot(sheet, srcSlot))
                {
                    SaveIcon(slot, outputs[i], 640, 640);
                }
            }
        }
    }

    public static void BuildSpriteSheet(string basePng, string dest, string anim)
    {
        const int frameW = 360;
        const int frameH = 360;
        const int frames = 4;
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

    static Bitmap CopySlot(Bitmap input, RectangleF srcSlot)
    {
        var slot = new Bitmap((int)Math.Ceiling(srcSlot.Width), (int)Math.Ceiling(srcSlot.Height), PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(slot))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            g.DrawImage(input, new RectangleF(0, 0, slot.Width, slot.Height), srcSlot, GraphicsUnit.Pixel);
        }
        return slot;
    }

    static void ChromaToAlpha(Bitmap bmp)
    {
        for (int y = 0; y < bmp.Height; y++)
        {
            for (int x = 0; x < bmp.Width; x++)
            {
                Color c = bmp.GetPixel(x, y);
                int dr = c.R - 255;
                int dg = c.G - 0;
                int db = c.B - 255;
                double dist = Math.Sqrt(dr * dr + dg * dg + db * db);
                if (dist < 96 || (c.R > 210 && c.B > 210 && c.G < 105))
                {
                    bmp.SetPixel(x, y, Color.Transparent);
                    continue;
                }

                if (dist < 190 && c.G < 145)
                {
                    int alpha = Math.Max(0, Math.Min(255, (int)((dist - 96) / 94.0 * 255)));
                    int g = Math.Max((int)c.G, 22);
                    int r = c.R;
                    int b = c.B;
                    if (r > g + 34 && b > g + 34)
                    {
                        r = Math.Max(g + 18, (r + g) / 2);
                        b = Math.Max(g + 18, (b + g) / 2);
                    }
                    bmp.SetPixel(x, y, Color.FromArgb(alpha, r, g, b));
                }
                else
                {
                    bmp.SetPixel(x, y, Color.FromArgb(255, c.R, c.G, c.B));
                }
            }
        }
    }

    static Rectangle FindAlphaBounds(Bitmap bmp)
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

        int expandX = Math.Max(5, bmp.Width / 42);
        int expandY = Math.Max(7, bmp.Height / 36);
        minX = Math.Max(0, minX - expandX);
        minY = Math.Max(0, minY - expandY);
        maxX = Math.Min(bmp.Width - 1, maxX + expandX);
        maxY = Math.Min(bmp.Height - 1, maxY + expandY);
        return Rectangle.FromLTRB(minX, minY, maxX + 1, maxY + 1);
    }

    static void SaveIcon(Bitmap slot, string dest, int outW, int outH)
    {
        Rectangle bounds = FindAlphaBounds(slot);
        using (var output = new Bitmap(outW, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(output))
        {
            SetQuality(g);
            g.Clear(Color.Transparent);
            float pad = outW * 0.075f;
            float scale = Math.Min((outW - pad * 2) / bounds.Width, (outH - pad * 2) / bounds.Height);
            float dw = bounds.Width * scale;
            float dh = bounds.Height * scale;
            var dst = new RectangleF((outW - dw) / 2f, (outH - dh) / 2f + outH * 0.015f, dw, dh);
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            g.DrawImage(slot, dst, bounds, GraphicsUnit.Pixel);
            output.Save(dest, ImageFormat.Png);
        }
    }

    static void DrawAnimFrame(Graphics g, Bitmap img, int x, int y, int w, int h, string anim, int f, int frames)
    {
        float phase = (float)Math.Sin((Math.PI * 2.0 * f) / frames);
        float scaleX = 0.83f;
        float scaleY = 0.83f;
        float dy = phase * h * -0.015f;
        float rot = 0f;
        if (anim == "happy")
        {
            dy = -Math.Abs(phase) * h * 0.045f;
            scaleY = 0.81f + Math.Abs(phase) * 0.035f;
            rot = phase * 2.4f;
        }
        else if (anim == "sleep")
        {
            dy = h * 0.018f;
            scaleY = 0.78f;
            scaleX = 0.87f;
        }

        var state = g.Save();
        g.TranslateTransform(x + w / 2f, y + h / 2f + dy);
        g.RotateTransform(rot);
        var dst = new RectangleF(-w * scaleX / 2f, -h * scaleY / 2f, w * scaleX, h * scaleY);
        g.DrawImage(img, dst);
        g.Restore(state);
    }

    static void SetQuality(Graphics g)
    {
        g.SmoothingMode = SmoothingMode.HighQuality;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.CompositingQuality = CompositingQuality.HighQuality;
    }
}
"@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing

function Backup-LeafAssets {
  New-Item -ItemType Directory -Force -Path $SheetBackupRoot | Out-Null
  New-Item -ItemType Directory -Force -Path $PngBackupRoot | Out-Null
  New-Item -ItemType Directory -Force -Path $SpriteBackupRoot | Out-Null

  Get-ChildItem -LiteralPath $SheetRoot -File -Filter "adults_leaf_*_8x1.png" | ForEach-Object {
    $dest = Join-Path $SheetBackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) { Copy-Item -LiteralPath $_.FullName -Destination $dest }
  }
  Get-ChildItem -LiteralPath $AdultPngRoot -File -Filter "leaf_*_adult_*.png" | ForEach-Object {
    $dest = Join-Path $PngBackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) { Copy-Item -LiteralPath $_.FullName -Destination $dest }
  }
  Get-ChildItem -LiteralPath $AdultSpriteRoot -File -Filter "leaf_*_adult_*.png" | ForEach-Object {
    $dest = Join-Path $SpriteBackupRoot $_.Name
    if (-not (Test-Path -LiteralPath $dest)) { Copy-Item -LiteralPath $_.FullName -Destination $dest }
  }
}

function Run-Import($ChildType, $SourcePath) {
  $targetSheetRoot = if ($Apply) { $SheetRoot } else { Join-Path $PreviewRoot "_ai_sheets" }
  $targetPngRoot = if ($Apply) { $AdultPngRoot } else { Join-Path $PreviewRoot "png\adults" }
  $targetSpriteRoot = if ($Apply) { $AdultSpriteRoot } else { Join-Path $PreviewRoot "spritesheets\adults" }
  $normalizedSheet = Join-Path $targetSheetRoot "adults_leaf_$($ChildType)_8x1.png"

  [LeafAdultImportOps]::NormalizeSheet($SourcePath, $normalizedSheet)

  $adultTypes = @("balanced","lovely","wild","wise","sleepy","gourmet","rare","neglect")
  $outputs = @()
  foreach ($adultType in $adultTypes) {
    $outputs += (Join-Path $targetPngRoot "leaf_$($ChildType)_adult_$adultType.png")
  }
  [LeafAdultImportOps]::ExtractAdults($normalizedSheet, $outputs)

  foreach ($adultType in $adultTypes) {
    $id = "leaf_$($ChildType)_adult_$adultType"
    $basePng = Join-Path $targetPngRoot "$id.png"
    foreach ($anim in @("idle","happy","sleep")) {
      $sprite = Join-Path $targetSpriteRoot "$($id)_$anim.png"
      [LeafAdultImportOps]::BuildSpriteSheet($basePng, $sprite, $anim)
    }
  }
}

if ($Apply) { Backup-LeafAssets }

$sources = @{
  care = $CareSheet
  play = $PlaySheet
  sleep = $SleepSheet
  mystery = $MysterySheet
}

foreach ($entry in $sources.GetEnumerator()) {
  if (-not (Test-Path -LiteralPath $entry.Value)) {
    throw "Missing generated source sheet: $($entry.Value)"
  }
}

foreach ($childType in @("care","play","sleep","mystery")) {
  Run-Import $childType $sources[$childType]
}

Write-Output "leaf_adult_redraw_imported=32"
Write-Output "normalized_sheet_size=2048x320"
Write-Output "apply=$Apply"
if ($Apply) {
  Write-Output "sheet_backup=$SheetBackupRoot"
  Write-Output "png_backup=$PngBackupRoot"
  Write-Output "sprite_backup=$SpriteBackupRoot"
} else {
  Write-Output "preview_root=$PreviewRoot"
}
