# Spacer Game — Changelog

All changes and modifications made to the project are documented here in reverse chronological order.

---

## [2026-12-17] — Homing Enemy Refactor

### New File: `enemy.js`

Extracted the `Enemy` class out of `index.js` into its own dedicated file, and replaced the old straight-line movement with true homing behaviour.

**What's in `enemy.js`:**

- **`Enemy` class** with the following properties:
  - `x`, `y` — position on the canvas
  - `radius`, `color` — appearance
  - `speed` — movement speed (default `1`, tunable per enemy)
  - `velocity` — `{ x, y }` recomputed every frame, no longer passed in constructor

- **`draw()`** — renders the enemy circle using the Canvas 2D API.

- **`update(player)`** — called every animation frame. Each frame it:
  1. Recalculates the angle from the enemy's current position to the **player's current position** using `Math.atan2`
  2. Recomputes `velocity.x` and `velocity.y` from that angle
  3. Advances the enemy's position — resulting in continuous homing/tracking behaviour

**Key difference from the old system:**

| | Old behaviour | New behaviour |
|---|---|---|
| Target | Fixed canvas center (`canvas.width/2`, `canvas.height/2`) | Player's live position (`player.x`, `player.y`) |
| Direction update | Calculated once at spawn, never changed | Recalculated every frame |
| Movement type | Straight line | Homing / tracking |
| Velocity source | Passed into constructor | Computed inside `update(player)` |

---

### Modified: `index.js`

| What changed | Before | After |
|---|---|---|
| `Enemy` class | Defined inline in `index.js` | Removed — now lives in `enemy.js` |
| `spawnEnemies` velocity block | Calculated `angle`, `velocity.x/y` toward canvas center | Removed entirely — enemy computes its own velocity |
| `Enemy` constructor call | `new Enemy(x, y, radius, color, velocity)` | `new Enemy(x, y, radius, color)` |
| Animation loop enemy call | `enemy.update()` | `enemy.update(player)` — passes live player reference |

---

### Modified: `index.html`

Added `enemy.js` as a script tag between `player.js` and `index.js`.

```html
<!-- Before -->
<script src="./player.js"></script>
<script src="./index.js"></script>

<!-- After -->
<script src="./player.js"></script>
<script src="./enemy.js"></script>
<script src="./index.js"></script>
```

---

## [2026-12-17] — Player Movement Refactor

### New File: `player.js`

Extracted the `Player` class out of `index.js` into its own dedicated file to separate concerns and keep the codebase organised.

**What's in `player.js`:**

- **`Player` class** with the following properties:
  - `x`, `y` — position on the canvas
  - `radius`, `color` — appearance
  - `velocity` — `{ x, y }` object updated each frame based on input
  - `speed` — movement speed (set to `4`)

- **`draw()`** — renders the player circle using the Canvas 2D API.

- **`update()`** — called every animation frame. Handles:
  - Reading key state and setting `velocity.x` / `velocity.y` accordingly
  - Moving the player by the computed velocity
  - **Boundary clamping** — prevents the player from leaving the canvas edges

- **Key state tracking** via a `keys` object:
  - Supported keys: `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `W`, `A`, `S`, `D`
  - `keydown` listener sets `keys[key].pressed = true`
  - `keyup` listener sets `keys[key].pressed = false`
  - Both WASD and arrow keys work simultaneously

---

### Modified: `index.js`

| What changed | Before | After |
|---|---|---|
| `Player` class | Defined inline in `index.js` | Removed — now lives in `player.js` |
| Animation loop player call | `player.draw()` | `player.update()` — processes movement every frame |
| Click-to-shoot aim origin | `canvas.width / 2`, `canvas.height / 2` | `player.x`, `player.y` — fires from the player's current position |
| Projectile spawn origin | `canvas.width / 2`, `canvas.height / 2` | `player.x`, `player.y` — projectile starts at the player |

---

### Modified: `index.html`

Added `player.js` as a script tag **before** `index.js` so the `Player` class and key listeners are available when the game script initialises.

```html
<!-- Before -->
<script src="./index.js"></script>

<!-- After -->
<script src="./player.js"></script>
<script src="./index.js"></script>
```

---

## Project File Structure

```
Canvas/Game/
├── index.html     — Game entry point, UI layout, script loading
├── index.js       — Core game loop, projectiles, particles, scoring
├── player.js      — Player class, movement logic, keyboard input handling
└── enemy.js       — Enemy class, homing movement logic
```

---

## External Libraries in Use

| Library | Version | Purpose |
|---|---|---|
| [Flowbite](https://flowbite.com/) | 5.0.0 | Tailwind CSS UI components (score display, modal) |
| [GSAP](https://greensock.com/gsap/) | 3.15.1 | Smooth enemy radius shrink animation on hit |
