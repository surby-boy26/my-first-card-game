# FreeCell

A browser-based FreeCell game built with React and Vite.

## Play online

The app is published at [surby-boy26.github.io/my-first-card-game](https://surby-boy26.github.io/my-first-card-game/). The GitHub Actions workflow deploys updates whenever changes are pushed to `main`.

## Run locally

```sh
npm install
npm run dev
```

## Play

Move cards in descending rank and alternating colors. Use the four free cells to temporarily hold cards, and build each suit from Ace to King in the foundations. Click a card and then its destination, drag cards between piles, or double-click a top card to send it home. Use **Undo** to take back a move or **New game** for a fresh deal.

FreeCell allows a movable sequence to be larger when empty cells and columns are available; the game enforces that limit automatically.

The Vite build uses the repository path when running in GitHub Actions so the app and its assets work from the GitHub Pages project URL.

## Checks

```sh
npm test
npm run build
```
