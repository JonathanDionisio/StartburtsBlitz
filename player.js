// Preload spaceship sprite
const shipImage = new Image()
shipImage.src = './asset/art/spaceship.png'

class Player {
    constructor(x, y, radius, color) {
        this.x = x
        this.y = y
        this.radius = radius   // still used for collision detection
        this.color = color
        this.velocity = { x: 0, y: 0 }
        this.speed = 4

        // Sprite draw size
        this.spriteSize = 40

        // Dash
        this.dashSpeed = 18
        this.dashDuration = 120        // ms the burst lasts
        this.dashCooldown = 5000       // ms before dash is available again
        this.dashActive = false
        this.dashVelocity = { x: 0, y: 0 }
        this._dashStartTime = null
        this._lastDashTime = -Infinity // ensures dash is ready at game start
    }

    // ── Rendering ────────────────────────────────────────────────────────────

    draw() {
        // Ship art points up (↑), atan2 points right (→) — offset by -90°
        const angle = Math.atan2(
            mouse.y - this.y,
            mouse.x - this.x
        ) - Math.PI / -2

        const half = this.spriteSize / 2

        c.save()
        c.translate(this.x, this.y)
        c.rotate(angle)

        // Draw spaceship centered on the player position
        // Ship art points right (→) = 0 rad, which matches atan2 convention
        if (shipImage.complete && shipImage.naturalWidth > 0) {
            c.drawImage(shipImage, -half, -half, this.spriteSize, this.spriteSize)
        } else {
            // Fallback circle while image loads
            c.beginPath()
            c.arc(0, 0, this.radius, 0, Math.PI * 2, false)
            c.fillStyle = this.color
            c.fill()
        }

        c.restore()

        // Cooldown arc drawn after restore so it stays upright (not rotated)
        this._drawCooldownArc()
    }

    _drawCooldownArc() {
        const now = performance.now()
        const elapsed = now - this._lastDashTime
        const progress = Math.min(elapsed / this.dashCooldown, 1) // 0 → 1

        const arcRadius = this.spriteSize / 2 + 6
        const startAngle = -Math.PI / 2                        // top of circle
        const endAngle = startAngle + Math.PI * 2 * progress

        c.beginPath()
        c.arc(this.x, this.y, arcRadius, startAngle, endAngle, false)
        c.strokeStyle = progress >= 1
            ? 'rgba(255, 255, 255, 0.85)'   // fully charged — bright white
            : 'rgba(100, 180, 255, 0.75)'    // charging — blue
        c.lineWidth = 2
        c.stroke()
    }

    // ── Movement & Dash ──────────────────────────────────────────────────────

    dash(dirX, dirY) {
        const now = performance.now()
        const ready = now - this._lastDashTime >= this.dashCooldown
        if (!ready || this.dashActive) return

        // Normalise direction so diagonal dashes aren't faster
        const len = Math.hypot(dirX, dirY)
        const nx = len > 0 ? dirX / len : 0
        const ny = len > 0 ? dirY / len : 0

        this.dashActive = true
        this.dashVelocity = { x: nx * this.dashSpeed, y: ny * this.dashSpeed }
        this._dashStartTime = now
        this._lastDashTime = now
        soundManager.playDash()
    }

    update() {
        const now = performance.now()

        // ── Resolve movement direction from held keys ─────────────────────
        let moveX = 0
        let moveY = 0

        if (keys.ArrowRight.pressed || keys.d.pressed) moveX = 1
        else if (keys.ArrowLeft.pressed  || keys.a.pressed) moveX = -1

        if (keys.ArrowDown.pressed  || keys.s.pressed) moveY = 1
        else if (keys.ArrowUp.pressed   || keys.w.pressed) moveY = -1

        // ── Dash burst overrides normal velocity while active ─────────────
        if (this.dashActive) {
            const dashElapsed = now - this._dashStartTime
            if (dashElapsed < this.dashDuration) {
                this.velocity.x = this.dashVelocity.x
                this.velocity.y = this.dashVelocity.y
            } else {
                this.dashActive = false
                this.velocity.x = moveX * this.speed
                this.velocity.y = moveY * this.speed
            }
        } else {
            this.velocity.x = moveX * this.speed
            this.velocity.y = moveY * this.speed
        }

        // ── Clamp to canvas bounds ────────────────────────────────────────
        const nextX = this.x + this.velocity.x
        const nextY = this.y + this.velocity.y

        if (nextX - this.radius > 0 && nextX + this.radius < canvas.width)  this.x = nextX
        if (nextY - this.radius > 0 && nextY + this.radius < canvas.height) this.y = nextY

        this.draw()
    }
}

// ── Key state tracking ───────────────────────────────────────────────────────

const keys = {
    ArrowUp:    { pressed: false },
    ArrowDown:  { pressed: false },
    ArrowLeft:  { pressed: false },
    ArrowRight: { pressed: false },
    w: { pressed: false },
    a: { pressed: false },
    s: { pressed: false },
    d: { pressed: false },
    ' ': { pressed: false },   // Spacebar — tracked so init() can reset it
}

window.addEventListener('keydown', (e) => {
    if (keys[e.key] !== undefined) {
        keys[e.key].pressed = true
    }

    // Spacebar triggers dash — initial press only (not key-repeat),
    // and only while a game is actively running
    if (e.key === ' ' && !e.repeat && animationId !== null) {
        e.preventDefault()   // prevent page scroll

        let dirX = 0
        let dirY = 0

        if (keys.ArrowRight.pressed || keys.d.pressed) dirX = 1
        else if (keys.ArrowLeft.pressed || keys.a.pressed) dirX = -1

        if (keys.ArrowDown.pressed || keys.s.pressed) dirY = 1
        else if (keys.ArrowUp.pressed || keys.w.pressed) dirY = -1

        // If not moving, dash toward the cursor instead
        if (dirX === 0 && dirY === 0) {
            const len = Math.hypot(mouse.x - player.x, mouse.y - player.y)
            if (len > 0) {
                dirX = (mouse.x - player.x) / len
                dirY = (mouse.y - player.y) / len
            } else {
                dirY = -1
            }
        }

        player.dash(dirX, dirY)
    }
})

window.addEventListener('keyup', (e) => {
    if (keys[e.key] !== undefined) {
        keys[e.key].pressed = false
    }
})
