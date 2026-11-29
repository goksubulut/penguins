# Penguin Meltdown — presentation

- `Penguin_Meltdown.pdf` — the deck to present (fonts embedded)
- `Penguin_Meltdown.pptx` — editable PowerPoint version, with speaker notes on every slide

## Fonts (install before editing the .pptx)

The deck uses three free Google fonts. They are in [`fonts/`](fonts/); install them (double-click → Install) or
PowerPoint will substitute other fonts:

- **Playfair Display** — titles
- **Great Vibes** — script accents (_Meltdown_, _the_, _Slide_ …)
- **Nunito** — body text

## Stickers and backgrounds

- Stickers come from `assets/source/stickers/`; `python3 make_stickers.py` removes their backgrounds into
  `assets/stickers/`. In PowerPoint each one is named `Sticker <name>` in the Selection Pane.
- Backgrounds are `assets/bg_dark.jpg`, `assets/bg_dark_content.jpg`, `assets/bg_light.jpg` and `assets/bg_divider.jpg` (1920×1080). Replace a
  file with the same name and rebuild, or change the layout background in PowerPoint (View → Slide Master).

## Rebuild

```bash
npm install
```

```bash
python3 prepare_assets.py   # backgrounds, high-res character art, QR code (needs pillow, numpy, scipy, qrcode)
```

```bash
NODE_PATH=node_modules node build_deck.cjs   # → Penguin_Meltdown.pptx
```

PDF: open the .pptx in PowerPoint → Export → PDF, or with LibreOffice:
`soffice --headless --convert-to pdf Penguin_Meltdown.pptx`.

Game screenshots in `assets/shot_*.jpg` were taken with Playwright from the running game.
`apply_theme.cjs` writes the deck's theme colours after pptxgenjs creates the file.

Background photos (provided by us) are in `assets/source/`; `python3 make_backgrounds.py` crops, blurs and darkens
them into the four slide backgrounds.
