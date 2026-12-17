# Spacer Game — Changelog

All changes and modifications made to the project are documented here in reverse chronological order.

---

## [2026-12-17] — How to Play Panel

### Modified: `index.html` + `index.js`

Added a **?** icon button fixed to the top-right corner of the screen. Clicking it opens a How to Play panel from the main menu.

**`index.html` — new elements:**

- `#howToPlayBtn` — circular icon button, `position: fixed; top: 0.75rem; right: 0.75rem`, `z-index: 20` so it sits above all panels. Placed outside the menu card so the card layout is unaffected.
- `#howToPlayEl` — new panel using the same `.panel` overlay system. Contains a styled list (`.htp-list`) with four instruction rows, each with an emoji icon and a short description:

| Icon | Instruction |
|---|---|
| 🕹️ | WASD or Arrow Keys to move |
| 🖱️ | Left click to shoot · Right click to dash |
| ⚡ | Collect power-ups to upgrade your ammo |
| 🎯 | Shoot homing spheres before they reach you |

**`index.js` — wiring:**
- `howToPlayEl` added to DOM refs, `showPanel` hide list, and the shoot-click guard
- `howToPlayBtn` click → sets `_prevPanel = mainMenuEl`, shows the panel
- `closeHowToPlayBtn` click → returns to main menu

---

## [2026-12-17] — Dash Remapped to Right-Click

### Modified: `player.js`

Replaced the Shift key dash trigger with right mouse button.

| Before | After |
|---|---|
| `Shift` key (keydown) | Right-click (`contextmenu` event) |

**Changes:**
- `Shift` removed from the `keys` tracking object — no longer needed
- The `keydown` Shift handler removed entirely
- New `contextmenu` listener added on `window`: calls `e.preventDefault()` to suppress the browser's native right-click menu, then triggers `player.dash()` using the same direction logic as before (held movement keys → cursor direction fallback)
- `animationId === null` guard retained so right-click does nothing while on menus or the game-over screen
- The `!e.repeat` guard is no longer needed — mouse events don't repeat

---

## [2026-12-17] — Pause Menu, Bug Fixes & Input Corrections

### New panel: Pause (`#pauseEl`) — `index.html` + `index.js`

Pressing **Escape** during gameplay pauses the game and shows an overlay panel with three options:

| Button | Action |
|---|---|
| ▶ Resume | Resumes the game (also triggered by Escape again) |
| 🔊 Audio Options | Opens the audio panel; Back returns to the pause panel |
| ↩ Main Menu | Stops BGM and returns to the main menu |

**How pause works (`index.js`):**
- `pauseGame()` — cancels `animationId`, clears `enemyInterval`, pauses BGM, resets all held key states, shows the pause panel. The canvas is **not** cleared — the frozen frame stays visible behind the overlay.
- `resumeGame()` — hides the panel, resumes BGM, restarts `animate()` and `spawnEnemies()`
- `isPaused` flag prevents Escape from double-firing
- The shoot-click guard updated to include `pauseEl`

**Pause panel styling (`index.html`):**
- Scoped entirely under `#pauseEl` — no shared styles touched
- Card: `max-width: 320px`, dark background, centered text
- Buttons: `width: 70%`, centered with `margin: auto`
- Title and tagline explicitly `text-align: center`

---

### Bug fix — Enemy count accumulating across restarts (`index.js`)

`startGame()` was calling `animate()` and `spawnEnemies()` without cancelling the previous game's loops first. Each restart stacked an additional `setInterval` spawner and a second `requestAnimationFrame` loop on top of the old ones.

**Fix:** `init()` now calls `cancelAnimationFrame(animationId)` and `clearInterval(enemyInterval)` before resetting state, and sets both to `null`. Subsequent calls to `animate()` and `spawnEnemies()` start clean.

---

### Bug fix — Dash velocity carrying into new game (`index.js` + `player.js`)

If movement keys were held when the player died, those keys remained `pressed: true` in the global `keys` object, causing the new player to immediately move in that direction. Additionally the browser fires repeated `keydown` events while Shift was held — the first repeat on the new player (which had `_lastDashTime = -Infinity`) instantly triggered a dash.

**Fixes:**
- `init()` iterates `Object.keys(keys)` and sets every entry to `pressed: false`, clearing all held-key state before each new game
- `Shift` added to the `keys` object so it was included in that reset
- `!e.repeat` guard added to the Shift handler so only the initial press fires a dash, not auto-repeated events
- `animationId !== null` guard on the Shift handler prevents dashes from firing while between games

*(Shift has since been replaced by right-click — see entry above.)*

---

### Bug fix — WASD stopped working (`index.js`)

A previous fix called `document.activeElement.blur()` inside `showPanel(null)` to strip focus from the name input field. This caused the browser `window` to lose focus in some cases, stopping `keydown`/`keyup` events from firing — WASD events were silently dropped while arrow keys still worked because browsers handle them differently at the OS level.

**Fix:** Removed the blanket `blur()` from `showPanel`. Instead, `playerNameInput.blur()` is called precisely where the save panel closes — in the Save button handler, the Back button handler, and at the top of `startGame()`.

---

## [2026-12-17] — Named Scoreboard Entries & Save Score Flow

### Modified: `index.html`

- Renamed the game-over **Scoreboard** button to **🏆 Save to Scoreboard**
- Added a new **Save Score panel** (`#saveScoreEl`) between the game-over modal and the scoreboard:
  - Shows the final score as a subtitle ("_N_ points")
  - Name input field: `maxlength="10"`, spaces blocked at the `keydown` level, value auto-uppercased as the player types
  - Inline error message (`#nameError`) shown if the player tries to save with an empty name
  - **✔ Save** button commits the entry and navigates to the scoreboard
  - **← Back** button returns to the game-over modal without saving

### Modified: `index.js`

**Scoreboard data model change:**

| Before | After |
|---|---|
| `localStorage` stored plain numbers: `[1200, 800, ...]` | Stores objects: `[{ name: "ACE", score: 1200 }, ...]` |

- `saveScore(name, value)` — takes a player name alongside the score; sorts by `entry.score` descending
- `renderScoreboard()` — now displays `entry.name` in bold beside the score; crown emoji on rank 1

**New panel and helpers:**
- `saveScoreEl` DOM reference added
- `showPanel()` updated to also hide `saveScoreEl`
- `openSaveScore()` — sets the subtitle to the current score, clears the input and error, shows the panel, and focuses the input
- `gameOverScoreboardBtn` now calls `openSaveScore()` instead of `openScoreboard()`

**Name input enforcement:**
- `keydown` listener prevents the space key from being typed
- `input` listener strips any whitespace that slips through (e.g. paste) and uppercases the value

**Score saving moved to explicit player action:**
- `_triggerPlayerDeath` no longer calls `saveScore()` automatically — the score is only persisted when the player fills in a name and clicks Save
- `endGame()` cleaned up to remove the leftover `saveScore()` call

---

## [2026-12-17] — Main Menu, Scoreboard & Audio Options

### Modified: `index.html`

Replaced the single start/game-over modal with a full main menu screen and four distinct panels:

| Panel | ID | Purpose |
|---|---|---|
| Main menu | `#mainMenuEl` | Shown at launch — Start Game, Scoreboard, Audio Options |
| Game-over modal | `#modalEl` | Shown on death — Play Again, Scoreboard, Main Menu |
| Scoreboard | `#scoreboardEl` | Top 10 all-time scores from localStorage |
| Audio options | `#audioOptionsEl` | Separate sliders for Music and Effects volume |

**Main menu design:**
- Game title "SPACER" in large blue text with a glow effect
- Three buttons: **▶ Start Game**, **🏆 Scoreboard**, **🔊 Audio Options**
- Dark card layout (`#111827` background, rounded corners, subtle border)

**Audio options panel:**
- Music slider — controls BGM volume (0–100%)
- Effects slider — controls SFX volume (0–100%)
- Live percentage display next to each slider updates as the slider moves

**Scoreboard panel:**
- Lists up to 10 entries with rank, label, and score in gold
- Crown emoji (👑) highlights the top score
- Empty state message when no scores have been recorded yet

---

### Modified: `sound.js`

Added background music support and split the single `volume` property into two separate controls.

**New BGM audio:**
- `_bgm` — `new Audio('./asset/audio/bgm.mp3')` with `loop = true` and `preload = 'auto'`
- `startBGM()` — resets playback to the start and plays; silently ignores autoplay policy blocks
- `stopBGM()` — pauses and resets to the beginning

**Volume split:**

| Property | Before | After |
|---|---|---|
| `volume` (single) | `0.6` applied to all audio | Removed |
| `sfxVolume` | — | `0.6` default; applied to every SFX clone on play |
| `bgmVolume` | — | `0.6` default; applied to `_bgm.volume` immediately on set |

Both properties have getters and setters. Setting `bgmVolume` takes effect on the currently-playing BGM immediately.

---

### Modified: `index.js`

**Menu navigation:**
- `showPanel(el)` — hides all four panels then shows the target; pass `null` to hide everything (during active gameplay)
- `openScoreboard(fromPanel)` — renders the scoreboard and shows the panel; records `fromPanel` so the back button returns to the correct place
- `openAudio(fromPanel)` — same pattern for the audio panel
- `closeOverlay()` — returns to `_prevPanel` if set, otherwise to the main menu

**Game lifecycle changes:**

| Event | Before | After |
|---|---|---|
| Game start | `startgameBtn` click → `init()` + `animate()` + `spawnEnemies()` | Same, plus `showPanel(null)` and `soundManager.startBGM()` |
| Player death | Showed modal directly | Saves score to localStorage, then shows game-over modal via `showPanel(modalEl)` |
| Return to menu | No option existed | **Main Menu** button on game-over modal calls `showPanel(mainMenuEl)` + `soundManager.stopBGM()` |

**Scoreboard persistence:**
- Scores stored under localStorage key `spacer_scores` as a JSON array
- `saveScore(value)` — appends, sorts descending, trims to top 10, persists
- `loadScores()` — returns the stored array, or `[]` on parse error
- `renderScoreboard()` — builds the `<ul>` list from `loadScores()`; shows an empty-state message when the array is empty

**Click-to-shoot guard:**
- The global `click` listener now returns early if any panel is currently visible, preventing accidental shots when clicking menu buttons

**Enemy interval tracking:**
- `enemyInterval` stored from `setInterval` in `spawnEnemies()` and cleared with `clearInterval` on player death — enemies stop spawning after game over

**Asset table update** — `bgm.mp3` added to `asset/audio/`:

```
└── asset/audio/
    ├── bgm.mp3         ← NEW — looping background music
    ├── shoot.mp3
    ...
```

---

## [2026-12-17] — Player Death Explosion

### Modified: `index.js`

When the player collides with an enemy, the game now plays a full explosion animation before showing the game-over modal.

**How it works:**

1. `cancelAnimationFrame` is called immediately — all enemies freeze in place
2. `_triggerPlayerDeath()` spawns **120 particles** at the player's position using the same `Particle` class used for enemy hit effects
   - Radius: 1–4 px (randomised)
   - Color: orange/yellow hue range (`hsl(0–60, 100%, 65%)`) for a fireball feel
   - Velocity: randomised spread up to ±7 px/frame in both axes
3. A dedicated `explodeLoop()` runs — it only draws and updates the death particles (enemies are frozen, the player sprite is gone)
4. Once every particle's `alpha` reaches 0, the loop ends and the game-over modal appears

**Result:** enemies stop, the player bursts into a dramatic fireball, then the UI shows the final score.

---

## [2026-12-17] — Sound Manager

### New File: `sound.js`

A centralized `SoundManager` class that loads, manages, and plays all game audio.

**Audio files (`asset/audio/`):**

| File | Event |
|---|---|
| `shoot.mp3` | Default projectile fired (no active power-up) |
| `pierce.mp3` | Projectile fired with **pierce** variant active |
| `split.mp3` | Projectile fired with **split** variant active |
| `big.mp3` | Projectile fired with **bigger** variant active |
| `dash.mp3` | Player dashes (Shift key) |
| `enemy boom.mp3` | Enemy fully destroyed |
| `power up.mp3` | Player picks up a power-up sphere |
| `death.mp3` | Player is hit — game over |

**`SoundManager` class:**

- All 8 files preloaded via `new Audio()` with `preload = 'auto'`
- `_play(key)` clones the audio node before playing — allows multiple overlapping sounds (e.g. rapid fire) without cutoff
- `playShoot()` selects the correct variant sound using the same priority order as the crosshair: **pierce → split → bigger → default**
- `volume` property (default `0.6`) applied to every clone at play time
- Autoplay policy errors are silently caught so a blocked sound never crashes the game
- `soundManager` singleton exported for use across all files

**Where each sound is called:**

| Call site | File | Method |
|---|---|---|
| Mouse click (fire) | `index.js` | `soundManager.playShoot()` |
| Enemy fully destroyed | `index.js` | `soundManager.playEnemyBoom()` |
| Player hit (game over) | `index.js` | `soundManager.playDeath()` |
| Power-up collected | `powerup.js` | `soundManager.playPowerUp()` |
| Dash launched | `player.js` | `soundManager.playDash()` |

**`index.html`** — `sound.js` added to load order between `cursor.js` and `index.js`:

```html
<script src="./cursor.js"></script>
<script src="./sound.js"></script>
<script src="./index.js"></script>
```

---

## [2026-12-17] — Canvas Crosshair with Beat Effect & Power-Up Color Variants

### New File: `cursor.js`

Replaced the CSS cursor with a fully canvas-drawn crosshair, giving complete control over animation and color swapping.

**New Assets used:**
| File | Variant |
|---|---|
| `crosshair.png` | Default (no active power-up) |
| `crosshairRED.png` | Pierce — projectiles pass through enemies |
| `crosshairGreen.png` | Split — projectiles split into 3 |
| `crosshairYellow.png` | Bigger — increased projectile size |

**`GameCursor` class:**

- All four images preloaded via `new Image()` at module level
- `_currentImage()` selects the active image using priority order: **pierce → split → bigger → default** — if two power-ups are active, the first in that order wins
- `draw()` — called every frame as the last draw call in `animate()` so the crosshair always renders on top of everything. Draws the current image centered on `mouse.x/y` at the computed scale
- `beat()` — triggers a quick expand-and-contract pulse. Scale peaks at **1.35×** using a `Math.sin(progress * Math.PI)` curve over **120ms**, giving a smooth pop then snap-back feel
- `gameCursor` singleton exported for use by `index.js`

---

### Modified: `index.js`

| What changed | Detail |
|---|---|
| `gameCursor.draw()` | Added as the last statement inside `animate()` — draws on top of all game objects |
| `gameCursor.beat()` | Called at the top of the `click` handler — triggers the beat before projectile logic runs |

---

### Modified: `index.html`

| What changed | Before | After |
|---|---|---|
| Canvas `cursor` CSS | `url('./crosshair.png') 30 30, crosshair` | `none` — cursor hidden, canvas-drawn crosshair takes over |
| Script load order | `powerup.js → index.js` | `powerup.js → cursor.js → index.js` |

---

## [2026-12-17] — Spaceship Sprite & Crosshair Cursor

### New Assets
- `spaceship.png` — 60×60 px player sprite, drawn pointing right (→)
- `crosshair.png` — 60×60 px custom cursor image, centered hotspot

### Modified: `player.js`

**Sprite rendering:**
- `shipImage` preloaded at module level via `new Image()` so it's ready before the first frame
- `draw()` now uses `c.save()` → `c.translate(this.x, this.y)` → `c.rotate(angle)` → `c.drawImage()` → `c.restore()` to render the sprite rotated toward the cursor each frame
- Sprite drawn at **40×40 px** centered on the player position (`-half, -half` offset)
- Angle calculated using `Math.atan2(mouse.y - this.y, mouse.x - this.x)` — reads the global `mouse` object from `index.js`
- Fallback white circle drawn if the image hasn't loaded yet
- `_drawCooldownArc()` called after `c.restore()` so the arc stays upright and is not affected by the sprite rotation
- Cooldown arc radius updated from `radius + 5` to `spriteSize / 2 + 6` to ring the sprite correctly
- Neutral dash (no movement key held) now fires **toward the cursor** instead of fixed upward

### Modified: `index.js`

- Global `mouse` object added: `{ x: 0, y: 0 }`
- `mousemove` listener maps `event.clientX/Y` through `getBoundingClientRect()` scale into canvas coordinates and stores the result in `mouse` — consistent with the same scaling used in the click handler

### Modified: `index.html`

- Canvas `cursor` CSS property set to `crosshair.png` with hotspot `30 30` (center of the 60×60 image)
- Falls back to the system `crosshair` cursor if the image fails to load

```css
canvas {
    cursor: url('./crosshair.png') 30 30, crosshair;
}
```

---

## [2026-12-17] — Responsiveness Fix: Coordinate Mapping & Resize Behaviour

### Modified: `index.js`

**Problem 1 — click coordinates were wrong after browser zoom/resize**

`event.clientX/Y` are CSS pixel coordinates. When the browser is zoomed or the window is resized, those values no longer map 1:1 onto canvas internal coordinates, causing projectiles to fire in the wrong direction.

Fixed by mapping mouse position through `getBoundingClientRect()` before computing the shoot angle:

```js
const rect   = canvas.getBoundingClientRect()
const scaleX = canvas.width  / rect.width
const scaleY = canvas.height / rect.height
const mouseX = (event.clientX - rect.left) * scaleX
const mouseY = (event.clientY - rect.top)  * scaleY
```

This correctly translates CSS pixel coordinates into canvas space at any zoom level or window size.

**Problem 2 — player was teleported to canvas centre on every resize**

The previous resize handler forced `player.x = canvas.width / 2` and `player.y = canvas.height / 2` unconditionally, snapping the player away from wherever they were on the map.

Fixed by preserving the player's **proportional position** across the resize:

```js
const ratioX = player.x / canvas.width
const ratioY = player.y / canvas.height
// ... resize canvas ...
player.x = ratioX * canvas.width
player.y = ratioY * canvas.height
```

If the player was 30% from the left before the resize, they remain 30% from the left after.

**Other changes in this session:**

| What changed | Detail |
|---|---|
| `centreX()` / `centreY()` helpers | Added as functions so canvas centre always reads current dimensions |
| Frozen `const x / y` removed | Replaced with `centreX()` / `centreY()` calls in `init()` and initial player spawn |
| `overflow: hidden` on `body` | Added to `index.html` to suppress scrollbars during resize |
| `display: block` on `canvas` | Added to `index.html` to remove the default inline element bottom gap |

---

## [2026-12-17] — Power-Up System

### New File: `powerup.js`

A self-contained power-up system covering spawning, pickup, effect stacking, and the in-game HUD indicator.

**Constants:**

| Name | Value | Purpose |
|---|---|---|
| `POWERUP_VARIANTS.PIERCE` | `'pierce'` | Projectiles pass through enemies |
| `POWERUP_VARIANTS.SPLIT` | `'split'` | Each shot fires 3 projectiles spread ±20° |
| `POWERUP_VARIANTS.BIGGER` | `'bigger'` | Projectile radius increased from 5 → 14 |
| `VARIANT_COLORS` | red / green / gold | Per-variant colour used on the sphere and HUD |

**`PowerUp` class — the collectible sphere:**
- Spawns at a random map position with a random variant
- Pulses in size using `Math.sin` on `performance.now()` to create a breathing effect
- Draws an outer glow ring, a coloured core, and a bright inner highlight dot
- `collected` flag signals the manager to remove it from the array

**`PowerUpManager` class:**

- `start()` — begins the recursive spawn timer (random delay 10 – 20 s)
- `stop()` / `reset()` — clears timers, arrays, and active effects (called on game restart via `init()`)
- `update(player)` — called every frame: expires elapsed effects, draws all spawned spheres, checks player pickup collision, calls `_drawHUD()`
- `_collect(powerUp, now)`:
  - If the variant is **already active**, extends its remaining duration by another 10 s
  - If the variant is **new**, adds it to `active` as a fresh 10 s stack alongside any other active variants
- `has(variant)` / `isPierce` / `isSplit` / `isBigger` — queried by the shoot handler each click

**HUD (`_drawHUD`):**
- Three small arc indicators positioned top-left of the screen, one per variant
- Each shows a draining arc (clockwise, matches remaining duration) in the variant's colour
- Dim background ring when inactive, bright arc + centre dot when active
- A single-letter label (P / S / B) inside each indicator — no numbers

---

### Modified: `index.js`

| What changed | Detail |
|---|---|
| `powerUpManager` declared | `let powerUpManager = new PowerUpManager()` alongside other game state |
| `init()` | Calls `powerUpManager.reset()` to clear effects and restart spawn timer on new game |
| `animate()` | Calls `powerUpManager.update(player)` each frame after `player.update()` |
| Projectile–enemy collision | Added `if (!projectile.pierce)` guard before both `projectiles.splice()` calls — pierce projectiles keep flying after hitting an enemy |
| Shoot handler (`click`) | Rewritten to read `powerUpManager.isBigger / isSplit / isPierce` and produce the appropriate projectile(s): bigger radius + gold colour, 3-way split at ±20° spread, or pierce flag on the projectile object |

**Stacking behaviour in the shoot handler:**
Effects combine multiplicatively — if both `split` and `bigger` are active, all three spread projectiles are large and gold. If `pierce` is also active, all three pass through enemies.

---

### Modified: `index.html`

Added `powerup.js` between `enemy.js` and `index.js`:

```html
<script src="./player.js"></script>
<script src="./enemy.js"></script>
<script src="./powerup.js"></script>
<script src="./index.js"></script>
```

---

## [2026-12-17] — Dash Skill & Cooldown Indicator

### Modified: `player.js`

Added a dash skill that lets the player briefly burst in the current movement direction to dodge incoming enemies.

**New properties on `Player`:**

| Property | Value | Purpose |
|---|---|---|
| `dashSpeed` | `18` | Velocity magnitude during the dash burst |
| `dashDuration` | `120` ms | How long the burst lasts |
| `dashCooldown` | `5000` ms | Time before dash can be used again |
| `dashActive` | `false` | Whether a dash is currently in progress |
| `dashVelocity` | `{ x, y }` | Computed direction vector for the burst |
| `_dashStartTime` | `null` | Timestamp when the current dash began |
| `_lastDashTime` | `-Infinity` | Timestamp of the last dash (ready at game start) |

**New method — `dash(dirX, dirY)`:**
- Checks cooldown using `performance.now()` — does nothing if still on cooldown
- Normalises the direction vector so diagonal dashes are not faster than cardinal ones
- Sets `dashActive`, stores the burst velocity, and records `_lastDashTime`

**Updated method — `update()`:**
- While `dashActive` is `true` and within `dashDuration`, the dash velocity overrides normal movement
- Once the burst expires, `dashActive` is cleared and normal movement resumes

**New private method — `_drawCooldownArc()`:**
- Drawn as a thin arc orbiting the player circle, 5 px outside the radius
- Fills clockwise from the top of the circle as the cooldown recovers
- **Blue** (`rgba(100, 180, 255, 0.75)`) while recharging
- **White** (`rgba(255, 255, 255, 0.85)`) when fully charged and ready

**Input — `Shift` key:**
- Reads the current held movement keys to determine dash direction
- If no movement key is held, dashes upward as a neutral fallback
- Added inside the existing `keydown` listener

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
├── index.html          — Game entry point, UI layout, script loading
├── index.js            — Core game loop, projectiles, particles, scoring
├── player.js           — Player class, movement logic, keyboard input, dash skill
├── enemy.js            — Enemy class, homing movement logic
├── powerup.js          — Power-up spawning, pickup, effect stacking, HUD indicators
├── cursor.js           — Canvas crosshair, beat effect on click, power-up color variants
├── sound.js            — Sound manager, all game audio events
├── spaceship.png       — Player sprite (60×60, points up)
├── crosshair.png       — Default crosshair cursor (60×60)
├── crosshairRED.png    — Pierce variant crosshair (60×60)
├── crosshairGreen.png  — Split variant crosshair (60×60)
├── crosshairYellow.png — Bigger variant crosshair (60×60)
└── asset/audio/        — All game sound files (mp3)
    ├── bgm.mp3
    ├── shoot.mp3
    ├── pierce.mp3
    ├── split.mp3
    ├── big.mp3
    ├── dash.mp3
    ├── enemy boom.mp3
    ├── power up.mp3
    └── death.mp3
```

---

## External Libraries in Use

| Library | Version | Purpose |
|---|---|---|
| [Flowbite](https://flowbite.com/) | 5.0.0 | Tailwind CSS UI components (score display, modal) |
| [GSAP](https://greensock.com/gsap/) | 3.15.1 | Smooth enemy radius shrink animation on hit |
