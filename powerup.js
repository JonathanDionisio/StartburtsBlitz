// ─────────────────────────────────────────────────────────────────────────────
// Power-up variants
// ─────────────────────────────────────────────────────────────────────────────
const POWERUP_VARIANTS = {
    PIERCE: 'pierce',   // projectiles pass through enemies
    SPLIT:  'split',    // each shot splits into 3
    BIGGER: 'bigger',   // projectile radius tripled
}

const VARIANT_LIST = Object.values(POWERUP_VARIANTS)

// Colour associated with each variant (used for the sphere and active HUD dot)
const VARIANT_COLORS = {
    [POWERUP_VARIANTS.PIERCE]: '#ff6b6b',   // red
    [POWERUP_VARIANTS.SPLIT]:  '#6bffb8',   // green
    [POWERUP_VARIANTS.BIGGER]: '#ffd56b',   // gold
}

// ─────────────────────────────────────────────────────────────────────────────
// PowerUp  — the collectible sphere on the map
// ─────────────────────────────────────────────────────────────────────────────
class PowerUp {
    constructor(x, y, variant) {
        this.x = x
        this.y = y
        this.radius = 10
        this.variant = variant
        this.color = VARIANT_COLORS[variant]
        this.collected = false

        // Pulse animation state
        this._birthTime = performance.now()
    }

    draw() {
        const now = performance.now()
        const t = (now - this._birthTime) / 1000          // seconds alive
        const pulse = 1 + 0.25 * Math.sin(t * 4)          // 0.75 → 1.25 scale
        const glowAlpha = 0.3 + 0.2 * Math.sin(t * 4)     // pulsing outer glow

        const r = this.radius * pulse

        // Outer glow ring
        c.beginPath()
        c.arc(this.x, this.y, r + 6, 0, Math.PI * 2, false)
        c.fillStyle = this.color.replace(')', `, ${glowAlpha})`).replace('rgb', 'rgba')
        // Fallback: build rgba manually from hex
        c.fillStyle = hexToRgba(this.color, glowAlpha)
        c.fill()

        // Core sphere
        c.beginPath()
        c.arc(this.x, this.y, r, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()

        // Bright inner highlight
        c.beginPath()
        c.arc(this.x - r * 0.25, this.y - r * 0.25, r * 0.3, 0, Math.PI * 2, false)
        c.fillStyle = 'rgba(255,255,255,0.55)'
        c.fill()
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// PowerUpManager  — spawning, pickup detection, active effect tracking
// ─────────────────────────────────────────────────────────────────────────────
class PowerUpManager {
    constructor() {
        this.spawned   = []          // PowerUp instances currently on the map
        this.active    = {}          // { [variant]: expiresAt (ms) }
        this._spawnTimer = null
        this._effectDuration = 10000 // 10 seconds per pickup
    }

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    start() {
        this._scheduleNextSpawn()
    }

    stop() {
        clearTimeout(this._spawnTimer)
        this.spawned = []
        this.active  = {}
    }

    reset() {
        this.stop()
        this.start()
    }

    // ── Spawning ──────────────────────────────────────────────────────────────

    _scheduleNextSpawn() {
        const delay = randomBetween(10000, 20000)
        this._spawnTimer = setTimeout(() => {
            this._spawnRandom()
            this._scheduleNextSpawn()
        }, delay)
    }

    _spawnRandom() {
        const margin = 60
        const x = randomBetween(margin, canvas.width  - margin)
        const y = randomBetween(margin, canvas.height - margin)
        const variant = VARIANT_LIST[Math.floor(Math.random() * VARIANT_LIST.length)]
        this.spawned.push(new PowerUp(x, y, variant))
    }

    // ── Update (call every frame from animate()) ──────────────────────────────

    update(player) {
        const now = performance.now()

        // Expire elapsed effects
        for (const variant in this.active) {
            if (now >= this.active[variant]) {
                delete this.active[variant]
            }
        }

        // Check pickup collisions & draw
        for (let i = this.spawned.length - 1; i >= 0; i--) {
            const pu = this.spawned[i]
            if (pu.collected) { this.spawned.splice(i, 1); continue }

            pu.draw()

            const dist = Math.hypot(player.x - pu.x, player.y - pu.y)
            if (dist - pu.radius - player.radius < 1) {
                this._collect(pu, now)
                this.spawned.splice(i, 1)
            }
        }

        // Draw HUD indicators for active effects
        this._drawHUD(now)
    }

    _collect(powerUp, now) {
        const variant  = powerUp.variant
        const duration = this._effectDuration

        soundManager.playPowerUp()

        if (this.active[variant]) {
            // Same variant already active — extend duration
            this.active[variant] += duration
        } else {
            // New variant — stack it
            this.active[variant] = now + duration
        }
    }

    // ── Active effect queries (used by shoot logic in index.js) ───────────────

    has(variant) {
        const now = performance.now()
        return !!this.active[variant] && now < this.active[variant]
    }

    get isPierce() { return this.has(POWERUP_VARIANTS.PIERCE) }
    get isSplit()  { return this.has(POWERUP_VARIANTS.SPLIT)  }
    get isBigger() { return this.has(POWERUP_VARIANTS.BIGGER) }

    // ── HUD — small coloured arcs near the top-left showing remaining time ────

    _drawHUD(now) {
        const variants = Object.values(POWERUP_VARIANTS)
        const startX = 16
        const startY = 36
        const spacing = 28
        const r = 10

        variants.forEach((variant, i) => {
            const cx = startX + r
            const cy = startY + i * spacing

            const isActive  = !!this.active[variant]
            const expiresAt = this.active[variant] || 0
            const progress  = isActive
                ? Math.max(0, (expiresAt - now) / this._effectDuration)
                : 0

            const color = VARIANT_COLORS[variant]

            // Background circle (dim)
            c.beginPath()
            c.arc(cx, cy, r, 0, Math.PI * 2, false)
            c.fillStyle = hexToRgba(color, 0.15)
            c.fill()
            c.strokeStyle = hexToRgba(color, 0.3)
            c.lineWidth = 1.5
            c.stroke()

            if (isActive) {
                // Remaining-time arc (drains clockwise)
                const endAngle = -Math.PI / 2 + Math.PI * 2 * progress
                c.beginPath()
                c.arc(cx, cy, r, -Math.PI / 2, endAngle, false)
                c.strokeStyle = color
                c.lineWidth = 2.5
                c.stroke()

                // Bright centre dot
                c.beginPath()
                c.arc(cx, cy, 3, 0, Math.PI * 2, false)
                c.fillStyle = color
                c.fill()
            }

            // Variant icon letter
            c.fillStyle = isActive ? color : hexToRgba(color, 0.4)
            c.font = 'bold 8px monospace'
            c.textAlign = 'center'
            c.textBaseline = 'middle'
            c.fillText(variant[0].toUpperCase(), cx, cy)
        })
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function randomBetween(min, max) {
    return Math.random() * (max - min) + min
}

function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgba(${r},${g},${b},${alpha})`
}
