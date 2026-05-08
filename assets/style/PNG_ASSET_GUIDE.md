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