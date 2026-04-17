# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the Game

Open `index.html` directly in a browser — no build step, no server required. The game runs as a standalone static page.

## Architecture

This is a single-page browser game with no dependencies or build tooling:

- **`index.html`** — layout only: canvas, HUD (score/best score), boundary-mode selector, game-over overlay
- **`game.js`** — all game logic; one global `game` state object, driven by `requestAnimationFrame`
- **`style.css`** — CSS custom properties for the color palette; responsive via `clamp` and `min()`

### Game loop (`game.js`)

`requestAnimationFrame(loop)` runs every frame. Each frame:
1. If `elapsed >= game.tickMs`, call `stepGame()` (fixed-timestep tick)
2. Call `render()` unconditionally

`stepGame()` resolves the current direction from held keys (`keyState` + `axisPriority`), advances the snake head, checks boundary mode (`wrap` vs `wall`), checks self-collision, handles food consumption, and speeds up every `SPEEDUP_EVERY_FOOD` foods eaten.

### Eight-direction input

Two keys can be held simultaneously for diagonal movement. `axisPriority` tracks which key on each axis was pressed most recently, used to break ties when both keys on an axis are held.

### Persistence

Best score is stored in `localStorage` under key `snake_best_score_v1`.

## Key Constants (`game.js` top)

| Constant | Purpose |
|---|---|
| `GRID_COLS / GRID_ROWS` | 30×30 grid |
| `CELL_SIZE` | 20 px per cell |
| `INITIAL_TICK_MS` | 140 ms starting speed |
| `SPEED_STEP_MS` | 6 ms reduction per speedup |
| `SPEEDUP_EVERY_FOOD` | Speed up every 3 foods |
| `MIN_TICK_MS` | 70 ms speed cap |
