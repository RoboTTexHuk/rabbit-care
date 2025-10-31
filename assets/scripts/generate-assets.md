# MCP — Asset Generation (Avatars & Icons)

Use your MCP image generation server with the Flux1‑Schnell model.

## Avatars (PNG 512×512)
Generate one image per mood and save to `assets/avatars/{mood}.png`:
- happy
- energetic
- calm
- tired
- sad

Base prompt:

```
kawaii rabbit avatar, plush toy style, juicy vibrant gradients, glossy highlights, big expressive eyes, rabbyt road style, clean background, mobile-friendly, high contrast, mood: HAPPY
```

Replace the mood word per file. Keep 1:1 square, transparent or clean background.

## Icons (SVG)
Generate minimalist, high-contrast icons in the same style and save to `assets/icons/`:
- feed.svg, water.svg, clean.svg, exercise.svg, groom.svg, vaccine.svg, weight.svg, calendar.svg, achievements.svg

Prompt idea:

```
minimal vector icon, juicy vibrant gradients, high contrast, rabbyt road style, clean background, scalable svg, subject: FEED/WATER/...
```

## Tips
- Keep edges crisp for mobile, 48–96px targets.
- Test in the app by switching moods on Dashboard.
- If a file is missing, the app falls back to a generated SVG placeholder.
