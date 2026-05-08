# AI Painted PNG Asset Pack

This pack replaces the generated-looking SVG/procedural PNG set.

Pipeline:
1. High-quality AI-painted atlas sheets are stored in ssets/_ai_sheets.
2. Individual production PNGs are extracted into ssets/png.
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