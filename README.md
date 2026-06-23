# FlashcardQuiz

A professional, production-ready flashcard quiz web application built with pure HTML, CSS, and JavaScript. No build tools, no frameworks, no dependencies.

![FlashcardQuiz](https://img.shields.io/badge/FlashcardQuiz-v1.0.0-5b5ef4?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen?style=flat-square)

## Features

- **3D card flip animation** to reveal answers
- **Add / Edit / Delete** flashcards with confirmation dialog
- **Previous / Next** navigation (keyboard arrow keys supported)
- **Search** flashcards by keyword (Ctrl+K to focus)
- **Category** support with dropdown filter
- **Dark mode / Light mode** toggle
- **Progress bar** showing current card position
- **Study view** (one card) and **Grid view** (browse all)
- **localStorage persistence** — cards survive page refresh
- **Responsive** — works on mobile, tablet, and desktop
- **Keyboard shortcuts**: Space to flip, ← → to navigate

## Quick Start

### Option 1 — Open directly (no server needed)

Just open `index.html` in any modern browser. Everything works immediately with no server or install step.

### Option 2 — Local dev server

```bash
npm install   # nothing to install — zero dependencies
npm run dev   # starts server at http://localhost:3000
```

Then open [http://localhost:3000](http://localhost:3000).

### Option 3 — `npm start`

```bash
npm start     # alias for npm run dev
```

## Deployment

### GitHub Pages

1. Push all files to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to **main branch / root**
4. Your site is live at `https://<username>.github.io/<repo>/`

### Netlify

1. Drag and drop the project folder onto [netlify.com/drop](https://netlify.com/drop)
2. Or connect your GitHub repo — Netlify auto-detects static sites (no build command needed)

### Vercel

```bash
npx vercel
```

Or import your GitHub repo at [vercel.com/new](https://vercel.com/new) — no framework preset required.

### Any Static Host

Upload `index.html`, `style.css`, and `script.js` to any static file host.

## Project Structure

```
flashcard-quiz/
├── index.html      # App markup — navbar, hero, card viewer, modals
├── style.css       # All styles — variables, dark mode, 3D flip, responsive
├── script.js       # All logic — CRUD, search, filter, localStorage, navigation
├── server.js       # Tiny zero-dependency Node.js static server (optional)
├── package.json    # npm scripts (dev/start/build)
└── README.md       # This file
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Flip current card |
| `←` / `→` | Previous / Next card |
| `Ctrl+K` | Focus search bar |

## Browser Support

Works in all modern browsers: Chrome, Firefox, Safari, Edge (any version from 2020+).

## License

MIT — free to use, modify, and distribute.
