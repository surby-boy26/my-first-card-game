# FreeCell

A browser-based FreeCell game built with React and Vite.

## Play online

The app is configured to publish at [surby-boy26.github.io/my-first-card-game](https://surby-boy26.github.io/my-first-card-game/). To enable the first deployment, open the repository's **Settings → Pages**, set the source to **GitHub Actions**, and rerun the **Deploy to GitHub Pages** workflow from the Actions tab. After that, updates deploy automatically whenever changes are pushed to `main`.

## Run locally

```sh
npm install
npm run dev
```

## Play

Move cards in descending rank and alternating colors. Use the four free cells to temporarily hold cards, and build each suit from Ace to King in the foundations. Click or tap a card and then its destination, drag cards between piles, or double-click/double-tap a card to send it home when legal. Press **Esc** to clear a selection, **⌘/Ctrl+Z** to undo, or **N** for a new deal.

FreeCell allows a movable sequence to be larger when empty cells and columns are available; the game enforces that limit automatically.

The Vite build uses the repository path when running in GitHub Actions so the app and its assets work from the GitHub Pages project URL.

## Checks

```sh
npm test
npm run build
```
