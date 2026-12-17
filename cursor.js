// ─────────────────────────────────────────────────────────────────────────────
// Crosshair images — one per power-up variant + default
// ─────────────────────────────────────────────────────────────────────────────
const crosshairImages = {
    default: loadImage('./asset/art/crosshair.png'),
    pierce:  loadImage('./asset/art/crosshairRED.png'),
    split:   loadImage('./asset/art/crosshairGreen.png'),
    bigger:  loadImage('./asset/art/crosshairYellow.png'),
}

function loadImage(src) {
    const img = new Image()
    img.src = src
    return img
}

// ─────────────────────────────────────────────────────────────────────────────
// GameCursor — drawn on canvas every frame, beat effect on click
// ─────────────────────────────────────────────────────────────────────────────
class GameCursor {
    constructor() {
        this.baseSize  = 60      // natural image size
        this.scale     = 1.0     // current draw scale (animated on click)

        // Beat animation state
        this._beating       = false
        this._beatStartTime = null
        this._beatDuration  = 120  // ms for one beat cycle (expand + contract)
        this._beatPeak      = 1.35 // how much it scales up at the peak
    }

    // Call this when the player fires a shot
    beat() {
        this._beating       = true
        this._beatStartTime = performance.now()
    }

    // Returns the correct image based on active power-ups
    // Priority: pierce > split > bigger > default
    _currentImage() {
        if (powerUpManager.isPierce) return crosshairImages.pierce
        if (powerUpManager.isSplit)  return crosshairImages.split
        if (powerUpManager.isBigger) return crosshairImages.bigger
        return crosshairImages.default
    }

    // Call every frame inside animate()
    draw() {
        const now = performance.now()

        // ── Beat animation ────────────────────────────────────────────────
        if (this._beating) {
            const elapsed  = now - this._beatStartTime
            const progress = elapsed / this._beatDuration  // 0 → 1

            if (progress >= 1) {
                this._beating = false
                this.scale    = 1.0
            } else {
                // Quick expand (first half) then snap back (second half)
                // Uses a smooth sine curve: peaks at progress = 0.5
                this.scale = 1.0 + (this._beatPeak - 1.0) * Math.sin(progress * Math.PI)
            }
        } else {
            this.scale = 1.0
        }

        // ── Draw crosshair centered on mouse position ─────────────────────
        const img  = this._currentImage()
        if (!img.complete || img.naturalWidth === 0) return

        const size    = this.baseSize * this.scale
        const half    = size / 2

        c.save()
        c.drawImage(img, mouse.x - half, mouse.y - half, size, size)
        c.restore()
    }
}

// Single instance used by index.js
const gameCursor = new GameCursor()
