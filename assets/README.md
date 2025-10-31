# 🐰 Rabbyt Road — Rabbit Care Assistant

A vibrant, gamified web app to help you track daily rabbit care with mood-based avatars, scoring, and streaks.

## Features

- **Dashboard**: Today's task checklist, care score ring, mood avatar, and streak counter
- **Tasks**: Mark daily care tasks (feeding, water, cleaning, exercise, grooming, vaccination)
- **Weight Tracker**: Chart your rabbit's weight over time (Chart.js)
- **Quick Tips**: AI-powered chat assistant (local FAQ + optional HuggingFace)
- **Settings**: Export/import data as JSON, configure HF token
- **Profile**: Manage rabbit info (name, breed, birth date, photo)

## Tech Stack

- **Pure HTML5 + CSS + ES modules JS** (no build step)
- **IndexedDB** via localForage (CDN)
- **Chart.js** for weight graphs
- **MiniSearch** for local FAQ search
- **Rabbyt Road theme**: juicy gradients, glass-morphism cards, mobile-first

## Quick Start

1. Open `index.html` in a modern browser (Chrome, Firefox, Safari, Edge)
2. No server or build required — runs entirely offline
3. Data stored locally in IndexedDB

## Gamification

- **Daily Score**: calculated from mandatory task completion (0–100%)
- **Mood Avatars**: 5 states based on 7-day rolling average
  - `happy` (≥85%), `energetic` (70–84%), `calm` (50–69%), `tired` (30–49%), `sad` (<30%)
- **Streak**: consecutive days with score ≥70%

## File Structure

```
├── index.html
├── css/
│   └── styles.css         # Rabbyt Road theme
├── js/
│   ├── app.js             # Bootstrap & subscriptions
│   ├── router.js          # Hash routing
│   ├── state.js           # Pub/sub store
│   ├── storage.js         # IndexedDB wrapper
│   ├── scoring.js         # Mood/score logic
│   └── pages/
│       ├── dashboard.js
│       ├── tasks.js
│       ├── weights.js
│       ├── tips.js
│       ├── settings.js
│       └── profile.js
├── assets/
│   ├── avatars/           # 5 mood SVGs (happy, energetic, calm, tired, sad)
│   └── icons/             # Task icons (feed, water, clean, etc.)
└── scripts/
    └── generate-assets.md # MCP prompts for custom art
```

## Data Persistence

- All data lives in IndexedDB (`localforage`)
- **Export**: Download JSON backup from Settings
- **Import**: Restore from JSON file
- No cloud sync (fully local)

## AI Assistant

- **Default**: local FAQ search (rabbits care basics)
- **Optional**: add HuggingFace token in Settings for cloud inference

## Customization

- Replace SVG avatars/icons in `assets/` for your own style
- See `scripts/generate-assets.md` for MCP Flux1-Schnell prompts
- Adjust color palette in `css/styles.css` `:root` variables

## Browser Compatibility

- Modern browsers with ES6 modules & IndexedDB support
- Mobile-optimized (responsive grid, touch targets ≥44px)

## License

MIT — free to use and modify

---

🐇 Happy caring!

