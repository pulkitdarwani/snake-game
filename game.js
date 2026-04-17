"use strict";

const GRID_COLS = 30;
const GRID_ROWS = 30;
const CELL_SIZE = 20;

const INITIAL_TICK_MS = 140;
const SPEED_STEP_MS = 6;
const SPEEDUP_EVERY_FOOD = 3;
const MIN_TICK_MS = 70;

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const finalScoreEl = document.getElementById("final-score");
const overlayEl = document.getElementById("game-over-overlay");
const boundaryModeEl = document.getElementById("boundary-mode");

canvas.width = GRID_COLS * CELL_SIZE;
canvas.height = GRID_ROWS * CELL_SIZE;

const keyState = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false
};

const axisPriority = {
  x: "ArrowRight",
  y: "ArrowDown"
};

const BEST_SCORE_KEY = "snake_best_score_v1";

const game = {
  snake: [],
  direction: { x: 1, y: 0 },
  pendingDirection: { x: 1, y: 0 },
  food: null,
  score: 0,
  bestScore: readBestScore(),
  foodsEaten: 0,
  tickMs: INITIAL_TICK_MS,
  lastTickTime: performance.now(),
  gameOver: false,
  boundaryMode: "wrap",
  flashUntil: 0
};

bestScoreEl.textContent = String(game.bestScore);
resetGame();
requestAnimationFrame(loop);

document.addEventListener("keydown", onKeyDown);
document.addEventListener("keyup", onKeyUp);

function onKeyDown(event) {
  const { key } = event;

  if (key in keyState) {
    keyState[key] = true;
    updateAxisPriority(key);
    event.preventDefault();
    return;
  }

  if (key === "r" || key === "R") {
    resetGame();
  }
}

function onKeyUp(event) {
  const { key } = event;
  if (key in keyState) {
    keyState[key] = false;
    event.preventDefault();
  }
}

function updateAxisPriority(key) {
  if (key === "ArrowLeft" || key === "ArrowRight") {
    axisPriority.x = key;
    return;
  }

  if (key === "ArrowUp" || key === "ArrowDown") {
    axisPriority.y = key;
  }
}

function loop(now) {
  const elapsed = now - game.lastTickTime;
  if (!game.gameOver && elapsed >= game.tickMs) {
    game.lastTickTime = now;
    stepGame();
  }

  render();
  requestAnimationFrame(loop);
}

function stepGame() {
  const proposedDirection = resolveDirection();
  if (!wouldReverse(proposedDirection)) {
    game.pendingDirection = proposedDirection;
  }

  game.direction = game.pendingDirection;

  const head = game.snake[0];
  let next = {
    x: head.x + game.direction.x,
    y: head.y + game.direction.y
  };

  if (game.boundaryMode === "wrap") {
    next = wrapPosition(next);
  } else if (isOutOfBounds(next)) {
    endGame();
    return;
  }

  if (snakeContains(next.x, next.y)) {
    endGame();
    return;
  }

  game.snake.unshift(next);

  if (next.x === game.food.x && next.y === game.food.y) {
    game.score += 10;
    game.foodsEaten += 1;
    if (game.score > game.bestScore) {
      game.bestScore = game.score;
      writeBestScore(game.bestScore);
    }

    if (game.foodsEaten % SPEEDUP_EVERY_FOOD === 0) {
      game.tickMs = Math.max(MIN_TICK_MS, game.tickMs - SPEED_STEP_MS);
    }

    game.food = spawnFood();
    game.flashUntil = performance.now() + 200;
    updateHud();
  } else {
    game.snake.pop();
  }
}

function resetGame() {
  const centerX = Math.floor(GRID_COLS / 2);
  const centerY = Math.floor(GRID_ROWS / 2);

  game.snake = [
    { x: centerX, y: centerY },
    { x: centerX - 1, y: centerY },
    { x: centerX - 2, y: centerY }
  ];
  game.direction = { x: 1, y: 0 };
  game.pendingDirection = { x: 1, y: 0 };
  game.score = 0;
  game.foodsEaten = 0;
  game.tickMs = INITIAL_TICK_MS;
  game.lastTickTime = performance.now();
  game.gameOver = false;
  game.boundaryMode = boundaryModeEl.value;
  game.food = spawnFood();

  keyState.ArrowUp = false;
  keyState.ArrowDown = false;
  keyState.ArrowLeft = false;
  keyState.ArrowRight = false;

  hideOverlay();
  updateHud();
}

function resolveDirection() {
  const horizontal = resolveAxis(
    keyState.ArrowLeft,
    keyState.ArrowRight,
    axisPriority.x,
    -1,
    1
  );
  const vertical = resolveAxis(
    keyState.ArrowUp,
    keyState.ArrowDown,
    axisPriority.y,
    -1,
    1
  );

  // Keep moving if no direction keys are active.
  if (horizontal === 0 && vertical === 0) {
    return game.direction;
  }

  return { x: horizontal, y: vertical };
}

function resolveAxis(negativeHeld, positiveHeld, priorityKey, negativeValue, positiveValue) {
  if (negativeHeld && positiveHeld) {
    if (priorityKey === "ArrowLeft" || priorityKey === "ArrowUp") {
      return negativeValue;
    }
    return positiveValue;
  }

  if (negativeHeld) {
    return negativeValue;
  }

  if (positiveHeld) {
    return positiveValue;
  }

  return 0;
}

function wouldReverse(candidate) {
  if (game.snake.length < 2) {
    return false;
  }

  const nextHead = {
    x: game.snake[0].x + candidate.x,
    y: game.snake[0].y + candidate.y
  };
  const neck = game.snake[1];
  return nextHead.x === neck.x && nextHead.y === neck.y;
}

function wrapPosition(pos) {
  return {
    x: (pos.x + GRID_COLS) % GRID_COLS,
    y: (pos.y + GRID_ROWS) % GRID_ROWS
  };
}

function isOutOfBounds(pos) {
  return pos.x < 0 || pos.x >= GRID_COLS || pos.y < 0 || pos.y >= GRID_ROWS;
}

function snakeContains(x, y) {
  for (let i = 0; i < game.snake.length; i += 1) {
    const segment = game.snake[i];
    if (segment.x === x && segment.y === y) {
      return true;
    }
  }
  return false;
}

function spawnFood() {
  let spot = null;
  while (!spot) {
    const candidate = {
      x: Math.floor(Math.random() * GRID_COLS),
      y: Math.floor(Math.random() * GRID_ROWS)
    };
    if (!snakeContains(candidate.x, candidate.y)) {
      spot = candidate;
    }
  }
  return spot;
}

function updateHud() {
  scoreEl.textContent = String(game.score);
  bestScoreEl.textContent = String(game.bestScore);
}

function endGame() {
  game.gameOver = true;
  finalScoreEl.textContent = String(game.score);
  showOverlay();
}

function showOverlay() {
  overlayEl.classList.remove("hidden");
}

function hideOverlay() {
  overlayEl.classList.add("hidden");
}

function render() {
  drawBoard();
  drawFood();
  drawSnake();
}

function drawBoard() {
  ctx.fillStyle = performance.now() < game.flashUntil ? "#d4f0e0" : "#f6f3ec";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#e6ddd3";
  ctx.lineWidth = 1;
  for (let x = 0; x <= GRID_COLS; x += 1) {
    const px = x * CELL_SIZE + 0.5;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= GRID_ROWS; y += 1) {
    const py = y * CELL_SIZE + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(canvas.width, py);
    ctx.stroke();
  }
}

function drawSnake() {
  for (let i = 0; i < game.snake.length; i += 1) {
    const segment = game.snake[i];
    const isHead = i === 0;

    ctx.fillStyle = isHead ? "#0f5b2f" : "#1d7f47";
    ctx.fillRect(
      segment.x * CELL_SIZE + 1,
      segment.y * CELL_SIZE + 1,
      CELL_SIZE - 2,
      CELL_SIZE - 2
    );
  }
}

function drawFood() {
  ctx.fillStyle = "#db4d3f";
  ctx.beginPath();
  ctx.arc(
    game.food.x * CELL_SIZE + CELL_SIZE / 2,
    game.food.y * CELL_SIZE + CELL_SIZE / 2,
    CELL_SIZE * 0.33,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

function readBestScore() {
  const raw = window.localStorage.getItem(BEST_SCORE_KEY);
  const value = Number.parseInt(raw || "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function writeBestScore(score) {
  window.localStorage.setItem(BEST_SCORE_KEY, String(score));
}
