$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$AssetRoot = Join-Path $Root "assets"

$Themes = @("leaf", "drop", "spark", "flame", "cloud", "moon", "stone", "berry")
$Personalities = @("care", "play", "sleep", "mystery")
$ResultTypes = @("balanced", "lovely", "wild", "wise", "sleepy", "gourmet", "rare", "neglect")
$ChildMotions = @("idle", "happy", "eat", "play", "wash", "sleep", "sad")
$AdultMotions = @("idle", "happy", "sleep")
$UiActions = @("feed", "play", "wash", "sleep", "snack", "pet", "dex", "settings")
$TutorialAssets = @("pointer_tap", "pointer_drag", "guide_arrow", "guide_sparkle")
$EffectAssets = @("hatch_glow", "hatch_crack_spark", "evolve_glow", "evolve_stars", "new_dex_badge")
$StatusEffectAssets = @("hungry_bubble", "happy_spark", "clean_sparkle", "sleepy_zzz", "messy_dust")
$MinigameIconAssets = @(
  "minigame_food_catch",
  "minigame_star_follow",
  "minigame_bubble_wash",
  "minigame_blanket_set",
  "minigame_memory_cards",
  "minigame_cloud_jump",
  "minigame_seed_care",
  "minigame_clue_find"
)
$BackgroundOverlayAssets = @("leaf_overlay", "water_overlay", "spark_overlay", "sleep_overlay", "rain_overlay")

function Add-AssetCheck($List, $Category, $Id, $RelativePath, $ExpectedWidth = $null, $ExpectedHeight = $null, $MinSize = $null, $Square = $false) {
  $FullPath = Join-Path $Root $RelativePath
  $Exists = Test-Path -LiteralPath $FullPath -PathType Leaf
  $Issue = ""
  $Width = $null
  $Height = $null

  if ($Exists -and ($ExpectedWidth -or $ExpectedHeight -or $MinSize -or $Square)) {
    try {
      $Image = [System.Drawing.Image]::FromFile($FullPath)
      $Width = $Image.Width
      $Height = $Image.Height
      $Image.Dispose()

      if ($ExpectedWidth -and $Width -ne $ExpectedWidth) { $Issue = "width $Width, expected $ExpectedWidth" }
      if (-not $Issue -and $ExpectedHeight -and $Height -ne $ExpectedHeight) { $Issue = "height $Height, expected $ExpectedHeight" }
      if (-not $Issue -and $MinSize -and ($Width -lt $MinSize -or $Height -lt $MinSize)) { $Issue = "size ${Width}x${Height}, expected at least ${MinSize}x${MinSize}" }
      if (-not $Issue -and $Square -and $Width -ne $Height) { $Issue = "size ${Width}x${Height}, expected square" }
    } catch {
      $Issue = "could not inspect image: $($_.Exception.Message)"
    }
  }

  $List.Add([pscustomobject]@{
    Category = $Category
    Id = $Id
    Path = $RelativePath
    Exists = $Exists
    Width = $Width
    Height = $Height
    Issue = $Issue
  }) | Out-Null
}

function Add-SpriteChecks($List, $Folder, $Id, $Motions, $FrameSize, $FramesByMotion) {
  foreach ($Motion in $Motions) {
    $Frames = $FramesByMotion[$Motion]
    Add-AssetCheck $List "Spritesheet" "$Id/$Motion" "assets/spritesheets/$Folder/$($Id)_$Motion.png" ($FrameSize * $Frames) $FrameSize
  }
}

function Get-ObjectPropertyCount($Object) {
  if ($null -eq $Object) { return 0 }
  return @($Object.PSObject.Properties).Count
}

function Get-ManifestEntry($Entries, $Id) {
  return @($Entries | Where-Object { $_.id -eq $Id } | Select-Object -First 1)
}

function Get-ManifestMapEntry($Map, $Id) {
  if ($null -eq $Map) { return $null }
  return $Map.PSObject.Properties[$Id].Value
}

function Get-DeclaredFileIssue($RelativePath, $Label) {
  if ([string]::IsNullOrWhiteSpace($RelativePath)) {
    return "$Label is missing a file path."
  }

  $FullPath = Join-Path $Root ($RelativePath -replace "/", "\")
  if (-not (Test-Path -LiteralPath $FullPath -PathType Leaf)) {
    return "$Label declares missing file: $RelativePath"
  }

  return $null
}

$Checks = New-Object System.Collections.Generic.List[object]

foreach ($Theme in $Themes) {
  $Egg = "egg_$Theme"
  Add-AssetCheck $Checks "Egg PNG" $Egg "assets/png/eggs/$Egg.png" $null $null 256 $true
  Add-SpriteChecks $Checks "eggs" $Egg @("idle", "hatch") 256 @{ idle = 4; hatch = 6 }
}

foreach ($Theme in $Themes) {
  foreach ($Personality in $Personalities) {
    $Child = "$($Theme)_child_$Personality"
    Add-AssetCheck $Checks "Child PNG" $Child "assets/png/children/$Child.png" $null $null 320 $true
    Add-SpriteChecks $Checks "children" $Child $ChildMotions 320 @{ idle = 4; happy = 4; eat = 4; play = 4; wash = 4; sleep = 4; sad = 4 }

    foreach ($ResultType in $ResultTypes) {
      $Adult = "$($Theme)_$($Personality)_adult_$ResultType"
      Add-AssetCheck $Checks "Adult PNG" $Adult "assets/png/adults/$Adult.png" $null $null 360 $true
      Add-SpriteChecks $Checks "adults" $Adult $AdultMotions 360 @{ idle = 4; happy = 4; sleep = 4 }
    }
  }
}

foreach ($Background in @("room_day", "room_night", "room_rain")) {
  Add-AssetCheck $Checks "Background" $Background "assets/backgrounds/$Background.png" 1080 1920
}

foreach ($Background in @(
  "egg_select_bg_ai",
  "room_storybook_day",
  "collection_album_bg_ai"
)) {
  Add-AssetCheck $Checks "AI storybook background" $Background "assets/backgrounds/$Background.png" 1024 1536
}

foreach ($Action in $UiActions) {
  Add-AssetCheck $Checks "UI button" $Action "assets/ui/buttons/button_$Action.png" 512 180
  Add-AssetCheck $Checks "UI icon" $Action "assets/ui/icons/icon_$Action.png" 256 256
}

Add-AssetCheck $Checks "UI panel" "status_panel" "assets/ui/panels/status_panel.png" 560 420
Add-AssetCheck $Checks "UI panel" "top_nameplate" "assets/ui/panels/top_nameplate.png" 900 180

foreach ($Panel in @(
  @{ Id = "wood_nameplate_ai"; Width = 440; Height = 125 },
  @{ Id = "paper_panel_ai"; Width = 480; Height = 270 },
  @{ Id = "button_yellow_ai"; Width = 410; Height = 135 },
  @{ Id = "button_green_ai"; Width = 410; Height = 125 },
  @{ Id = "button_orange_ai"; Width = 400; Height = 120 },
  @{ Id = "button_aqua_ai"; Width = 510; Height = 115 },
  @{ Id = "action_dock_ai"; Width = 575; Height = 120 }
)) {
  Add-AssetCheck $Checks "AI storybook panel" $Panel.Id "assets/ui/panels/$($Panel.Id).png" $Panel.Width $Panel.Height
}

foreach ($Asset in $TutorialAssets) {
  Add-AssetCheck $Checks "Tutorial UI" $Asset "assets/ui/tutorial/$Asset.png" 256 256
}

foreach ($Asset in $EffectAssets) {
  Add-AssetCheck $Checks "Effect UI" $Asset "assets/ui/effects/$Asset.png" 256 256
}

foreach ($Asset in $StatusEffectAssets) {
  Add-AssetCheck $Checks "Status effect UI" $Asset "assets/ui/status-effects/$Asset.png" 256 256
}

foreach ($Asset in $MinigameIconAssets) {
  Add-AssetCheck $Checks "Minigame icon" $Asset "assets/ui/minigames/$Asset.png" 96 96
}

Add-AssetCheck $Checks "AI minigame playfield" "minigame_playfields_ai_atlas" "assets/ui/minigames/minigame_playfields_ai_atlas.png" 1536 1024
foreach ($Playfield in @(
  @{ Id = "playfield_bubble_wash_ai"; Width = 360; Height = 285 },
  @{ Id = "playfield_food_catch_ai"; Width = 330; Height = 285 },
  @{ Id = "playfield_blanket_set_ai"; Width = 330; Height = 285 },
  @{ Id = "playfield_star_follow_ai"; Width = 365; Height = 285 },
  @{ Id = "playfield_memory_cards_ai"; Width = 360; Height = 285 },
  @{ Id = "playfield_cloud_jump_ai"; Width = 330; Height = 285 },
  @{ Id = "playfield_seed_care_ai"; Width = 330; Height = 285 },
  @{ Id = "playfield_clue_find_ai"; Width = 365; Height = 285 }
)) {
  Add-AssetCheck $Checks "AI minigame playfield" $Playfield.Id "assets/ui/minigames/$($Playfield.Id).png" $Playfield.Width $Playfield.Height
}

foreach ($Asset in $BackgroundOverlayAssets) {
  Add-AssetCheck $Checks "Background overlay" $Asset "assets/backgrounds/overlays/$Asset.png" 720 720
}

Add-AssetCheck $Checks "Manifest" "assets/manifest.json" "assets/manifest.json"

$ManifestIssues = @()
$ManifestPath = Join-Path $AssetRoot "manifest.json"
if (Test-Path -LiteralPath $ManifestPath -PathType Leaf) {
  try {
    $ManifestJson = [System.IO.File]::ReadAllText($ManifestPath, [System.Text.Encoding]::UTF8)
    $Manifest = $ManifestJson | ConvertFrom-Json
    if ($Manifest.version -ne 1) { $ManifestIssues += "manifest.version should be 1." }
    if ($Manifest.format -ne "png") { $ManifestIssues += "manifest.format should be png." }
    if ($Manifest.frameSize.egg -ne 256) { $ManifestIssues += "manifest.frameSize.egg should be 256." }
    if ($Manifest.frameSize.child -ne 320) { $ManifestIssues += "manifest.frameSize.child should be 320." }
    if ($Manifest.frameSize.adult -ne 360) { $ManifestIssues += "manifest.frameSize.adult should be 360." }
    if (@($Manifest.eggs).Count -ne 8) { $ManifestIssues += "manifest.eggs should contain 8 entries." }
    if (@($Manifest.children).Count -ne 32) { $ManifestIssues += "manifest.children should contain 32 entries." }
    if (@($Manifest.adults).Count -ne 256) { $ManifestIssues += "manifest.adults should contain 256 entries." }
    if (@($Manifest.backgrounds).Count -lt 3) { $ManifestIssues += "manifest.backgrounds should contain at least 3 entries." }
    if (@($Manifest.ui).Count -lt 10) { $ManifestIssues += "manifest.ui should contain the required UI entries." }
    if ((Get-ObjectPropertyCount ($Manifest.tutorial)) -ne $TutorialAssets.Count) { $ManifestIssues += "manifest.tutorial should contain $($TutorialAssets.Count) entries." }
    if ((Get-ObjectPropertyCount ($Manifest.effects)) -ne $EffectAssets.Count) { $ManifestIssues += "manifest.effects should contain $($EffectAssets.Count) entries." }
    if ((Get-ObjectPropertyCount ($Manifest.statusEffects)) -ne $StatusEffectAssets.Count) { $ManifestIssues += "manifest.statusEffects should contain $($StatusEffectAssets.Count) entries." }
    if ((Get-ObjectPropertyCount ($Manifest.minigameIcons)) -ne $MinigameIconAssets.Count) { $ManifestIssues += "manifest.minigameIcons should contain $($MinigameIconAssets.Count) entries." }
    if ((Get-ObjectPropertyCount ($Manifest.backgroundOverlays)) -ne $BackgroundOverlayAssets.Count) { $ManifestIssues += "manifest.backgroundOverlays should contain $($BackgroundOverlayAssets.Count) entries." }
    if ([string]::IsNullOrWhiteSpace($Manifest.assetPackVersion)) { $ManifestIssues += "manifest.assetPackVersion is required." }
    if ([string]::IsNullOrWhiteSpace($Manifest.sourceSheetVersion)) { $ManifestIssues += "manifest.sourceSheetVersion is required." }
    if (@($Manifest.sourceSheets).Count -eq 0) { $ManifestIssues += "manifest.sourceSheets should list _ai_sheets source PNGs." }

    foreach ($Theme in $Themes) {
      $Egg = "egg_$Theme"
      $Entry = Get-ManifestEntry $Manifest.eggs $Egg
      $ExpectedPath = "assets/png/eggs/$Egg.png"
      if (-not $Entry) {
        $ManifestIssues += "manifest.eggs is missing $Egg."
      } else {
        if ($Entry.file -ne $ExpectedPath) { $ManifestIssues += "manifest.eggs[$Egg].file should be $ExpectedPath." }
        if ([string]::IsNullOrWhiteSpace($Entry.name)) { $ManifestIssues += "manifest.eggs[$Egg].name is required." }
        if ([string]::IsNullOrWhiteSpace($Entry.description)) { $ManifestIssues += "manifest.eggs[$Egg].description is required." }
        if ([string]::IsNullOrWhiteSpace($Entry.hint)) { $ManifestIssues += "manifest.eggs[$Egg].hint is required." }
      }
    }

    foreach ($Theme in $Themes) {
      foreach ($Personality in $Personalities) {
        $Child = "$($Theme)_child_$Personality"
        $Entry = Get-ManifestEntry $Manifest.children $Child
        $ExpectedPath = "assets/png/children/$Child.png"
        if (-not $Entry) {
          $ManifestIssues += "manifest.children is missing $Child."
        } else {
          if ($Entry.file -ne $ExpectedPath) { $ManifestIssues += "manifest.children[$Child].file should be $ExpectedPath." }
          if ([string]::IsNullOrWhiteSpace($Entry.name)) { $ManifestIssues += "manifest.children[$Child].name is required." }
          if ([string]::IsNullOrWhiteSpace($Entry.description)) { $ManifestIssues += "manifest.children[$Child].description is required." }
          if ([string]::IsNullOrWhiteSpace($Entry.hint)) { $ManifestIssues += "manifest.children[$Child].hint is required." }
        }

        foreach ($ResultType in $ResultTypes) {
          $Adult = "$($Theme)_$($Personality)_adult_$ResultType"
          $Entry = Get-ManifestEntry $Manifest.adults $Adult
          $ExpectedPath = "assets/png/adults/$Adult.png"
          if (-not $Entry) {
            $ManifestIssues += "manifest.adults is missing $Adult."
          } else {
            if ($Entry.file -ne $ExpectedPath) { $ManifestIssues += "manifest.adults[$Adult].file should be $ExpectedPath." }
            if ([string]::IsNullOrWhiteSpace($Entry.name)) { $ManifestIssues += "manifest.adults[$Adult].name is required." }
            if ([string]::IsNullOrWhiteSpace($Entry.description)) { $ManifestIssues += "manifest.adults[$Adult].description is required." }
            if ([string]::IsNullOrWhiteSpace($Entry.hint)) { $ManifestIssues += "manifest.adults[$Adult].hint is required." }
          }
        }
      }
    }

    foreach ($Background in @("room_day", "room_night", "room_rain")) {
      $Entry = Get-ManifestEntry $Manifest.backgrounds $Background
      $ExpectedPath = "assets/backgrounds/$Background.png"
      if (-not $Entry) {
        $ManifestIssues += "manifest.backgrounds is missing $Background."
      } else {
        if ($Entry.file -ne $ExpectedPath) { $ManifestIssues += "manifest.backgrounds[$Background].file should be $ExpectedPath." }
        if ([string]::IsNullOrWhiteSpace($Entry.name)) { $ManifestIssues += "manifest.backgrounds[$Background].name is required." }
        if ([string]::IsNullOrWhiteSpace($Entry.description)) { $ManifestIssues += "manifest.backgrounds[$Background].description is required." }
      }
    }

    foreach ($Action in $UiActions) {
      $Entry = Get-ManifestEntry $Manifest.ui $Action
      $ExpectedButton = "assets/ui/buttons/button_$Action.png"
      $ExpectedIcon = "assets/ui/icons/icon_$Action.png"
      if (-not $Entry) {
        $ManifestIssues += "manifest.ui is missing $Action."
      } else {
        if ($Entry.button -ne $ExpectedButton) { $ManifestIssues += "manifest.ui[$Action].button should be $ExpectedButton." }
        if ($Entry.icon -ne $ExpectedIcon) { $ManifestIssues += "manifest.ui[$Action].icon should be $ExpectedIcon." }
        if ([string]::IsNullOrWhiteSpace($Entry.label)) { $ManifestIssues += "manifest.ui[$Action].label is required." }
      }
    }

    foreach ($Panel in @("status_panel", "top_nameplate")) {
      $Entry = Get-ManifestEntry $Manifest.ui $Panel
      $ExpectedPath = "assets/ui/panels/$Panel.png"
      if (-not $Entry) {
        $ManifestIssues += "manifest.ui is missing $Panel."
      } elseif ($Entry.file -ne $ExpectedPath) {
        $ManifestIssues += "manifest.ui[$Panel].file should be $ExpectedPath."
      }
    }

    foreach ($Group in @(
      @{ Name = "tutorial"; Map = $Manifest.tutorial; Ids = $TutorialAssets; Folder = "assets/ui/tutorial" },
      @{ Name = "effects"; Map = $Manifest.effects; Ids = $EffectAssets; Folder = "assets/ui/effects" },
      @{ Name = "statusEffects"; Map = $Manifest.statusEffects; Ids = $StatusEffectAssets; Folder = "assets/ui/status-effects" },
      @{ Name = "minigameIcons"; Map = $Manifest.minigameIcons; Ids = $MinigameIconAssets; Folder = "assets/ui/minigames" },
      @{ Name = "backgroundOverlays"; Map = $Manifest.backgroundOverlays; Ids = $BackgroundOverlayAssets; Folder = "assets/backgrounds/overlays" }
    )) {
      foreach ($Id in $Group.Ids) {
        $Entry = Get-ManifestMapEntry $Group.Map $Id
        $ExpectedPath = "$($Group.Folder)/$Id.png"
        if (-not $Entry) {
          $ManifestIssues += "manifest.$($Group.Name) is missing $Id."
        } else {
          if ($Entry.file -ne $ExpectedPath) { $ManifestIssues += "manifest.$($Group.Name)[$Id].file should be $ExpectedPath." }
          if ([string]::IsNullOrWhiteSpace($Entry.label)) { $ManifestIssues += "manifest.$($Group.Name)[$Id].label is required." }
        }
      }
    }

    foreach ($Sprite in @($Manifest.spritesheets)) {
      if ([string]::IsNullOrWhiteSpace($Sprite.kind) -or [string]::IsNullOrWhiteSpace($Sprite.owner) -or [string]::IsNullOrWhiteSpace($Sprite.animation)) {
        $ManifestIssues += "manifest.spritesheets[$($Sprite.id)] should include kind, owner, and animation."
        continue
      }

      $ExpectedFrameSize = if ($Sprite.kind -eq "egg") { 256 } elseif ($Sprite.kind -eq "adult") { 360 } else { 320 }
      $ExpectedFrames = if ($Sprite.kind -eq "egg" -and $Sprite.animation -eq "hatch") { 6 } else { 4 }
      $ExpectedFolder = if ($Sprite.kind -eq "egg") { "eggs" } elseif ($Sprite.kind -eq "adult") { "adults" } else { "children" }
      $ExpectedPath = "assets/spritesheets/$ExpectedFolder/$($Sprite.owner)_$($Sprite.animation).png"
      if ($Sprite.file -ne $ExpectedPath) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].file should be $ExpectedPath." }
      if ($Sprite.frameWidth -ne $ExpectedFrameSize) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].frameWidth should be $ExpectedFrameSize." }
      if ($Sprite.frameHeight -ne $ExpectedFrameSize) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].frameHeight should be $ExpectedFrameSize." }
      if ($Sprite.frameCount -ne $ExpectedFrames) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].frameCount should be $ExpectedFrames." }
      if ($Sprite.sheetWidth -ne ($ExpectedFrameSize * $ExpectedFrames)) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].sheetWidth should be $($ExpectedFrameSize * $ExpectedFrames)." }
      if ($Sprite.sheetHeight -ne $ExpectedFrameSize) { $ManifestIssues += "manifest.spritesheets[$($Sprite.id)].sheetHeight should be $ExpectedFrameSize." }
    }

    $DeclaredPaths = New-Object System.Collections.Generic.List[object]
    foreach ($Entry in @($Manifest.eggs) + @($Manifest.children) + @($Manifest.adults) + @($Manifest.backgrounds) + @($Manifest.spritesheets)) {
      if ($Entry.file) { $DeclaredPaths.Add([pscustomobject]@{ Label = $Entry.id; Path = $Entry.file }) | Out-Null }
    }
    foreach ($Entry in @($Manifest.ui)) {
      if ($Entry.file) { $DeclaredPaths.Add([pscustomobject]@{ Label = $Entry.id; Path = $Entry.file }) | Out-Null }
      if ($Entry.button) { $DeclaredPaths.Add([pscustomobject]@{ Label = "$($Entry.id).button"; Path = $Entry.button }) | Out-Null }
      if ($Entry.icon) { $DeclaredPaths.Add([pscustomobject]@{ Label = "$($Entry.id).icon"; Path = $Entry.icon }) | Out-Null }
    }
    foreach ($Group in @($Manifest.tutorial, $Manifest.effects, $Manifest.statusEffects, $Manifest.minigameIcons, $Manifest.backgroundOverlays)) {
      if ($Group) {
        foreach ($Property in $Group.PSObject.Properties) {
          if ($Property.Value.file) { $DeclaredPaths.Add([pscustomobject]@{ Label = $Property.Name; Path = $Property.Value.file }) | Out-Null }
        }
      }
    }
    foreach ($Entry in @($Manifest.sourceSheets)) {
      $DeclaredPaths.Add([pscustomobject]@{ Label = "sourceSheets"; Path = $Entry }) | Out-Null
    }
    foreach ($Declared in $DeclaredPaths) {
      $Issue = Get-DeclaredFileIssue $Declared.Path "manifest.$($Declared.Label)"
      if ($Issue) { $ManifestIssues += $Issue }
    }

    $SourceSheetRoot = Join-Path $AssetRoot "_ai_sheets"
    if (Test-Path -LiteralPath $SourceSheetRoot -PathType Container) {
      foreach ($Sheet in Get-ChildItem -File -LiteralPath $SourceSheetRoot -Filter *.png) {
        $ExpectedPath = "assets/_ai_sheets/$($Sheet.Name)"
        if (@($Manifest.sourceSheets) -notcontains $ExpectedPath) {
          $ManifestIssues += "manifest.sourceSheets is missing $ExpectedPath."
        }
      }
    }
  } catch {
    $ManifestIssues += "manifest.json could not be parsed: $($_.Exception.Message)"
  }
} else {
  $ManifestIssues += "manifest.json is missing."
}

$Missing = @($Checks | Where-Object { -not $_.Exists })
$BadDimensions = @($Checks | Where-Object { $_.Exists -and $_.Issue })

Write-Output "Asset validation report"
Write-Output "Root: $Root"
Write-Output "Checked: $($Checks.Count)"
Write-Output "Present: $($Checks.Count - $Missing.Count)"
Write-Output "Missing: $($Missing.Count)"
Write-Output "Dimension issues: $($BadDimensions.Count)"
Write-Output "Manifest issues: $($ManifestIssues.Count)"

if ($Missing.Count -gt 0) {
  Write-Output ""
  Write-Output "Missing assets:"
  $Missing |
    Sort-Object Category, Id |
    ForEach-Object { Write-Output "- [$($_.Category)] $($_.Id): $($_.Path)" }
}

if ($BadDimensions.Count -gt 0) {
  Write-Output ""
  Write-Output "Dimension issues:"
  $BadDimensions |
    Sort-Object Category, Id |
    ForEach-Object { Write-Output "- [$($_.Category)] $($_.Id): $($_.Path) ($($_.Issue))" }
}

if ($ManifestIssues.Count -gt 0) {
  Write-Output ""
  Write-Output "Manifest issues:"
  foreach ($Issue in $ManifestIssues) {
    Write-Output "- $Issue"
  }
}

if ($Missing.Count -gt 0 -or $BadDimensions.Count -gt 0 -or $ManifestIssues.Count -gt 0) {
  exit 1
}

Write-Output ""
Write-Output "All required final PNG assets are present and dimensionally valid."
