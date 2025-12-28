# Discover Canada Flashcards (GitHub Pages)

This folder is a static flashcard web app that reads a CSV deck.

## Files
- `index.html` — app UI
- `styles.css` — styling
- `app.js` — logic
- `flashcards.csv` — your deck (default deck name the app tries to load)

## Quick start (local)
Open `index.html` with a local server (recommended), for example:
- VS Code: **Live Server** extension
- Python: `python -m http.server`

Then go to `http://localhost:8000`

## GitHub Pages
1. Create a new GitHub repo (or use an existing one).
2. Copy these files into the repo root (or into `/docs`).
3. Make sure your deck is named **`flashcards.csv`** and sits next to `index.html`.
4. In GitHub: **Settings → Pages → Build and deployment**
   - Source: `Deploy from a branch`
   - Branch: `main` and folder `/root` (or `/docs` if you used docs)
5. Visit your GitHub Pages URL.

## CSV format
Minimum required columns:
- `front`
- `back`

Optional columns:
- `id`, `type`, `tags`, `page`

Tip: Use tags like `definition`, `examples`, `entity`, `tail`, `head`, `mid` to filter.
