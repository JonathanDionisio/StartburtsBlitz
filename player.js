class Player {
    constructor(x, y, radius, color) {
        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity = { x: 0, y: 0 }
        this.speed = 4
    }

    draw() {
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
    }

    update() {
        this.draw()

        // Horizontal movement
        if (keys.ArrowRight.pressed || keys.d.pressed) {
            this.velocity.x = this.speed
        } else if (keys.ArrowLeft.pressed || keys.a.pressed) {
            this.velocity.x = -this.speed
        } else {
            this.velocity.x = 0
        }

        // Vertical movement
        if (keys.ArrowDown.pressed || keys.s.pressed) {
            this.velocity.y = this.speed
        } else if (keys.ArrowUp.pressed || keys.w.pressed) {
            this.velocity.y = -this.speed
        } else {
            this.velocity.y = 0
        }

        // Clamp to canvas bounds
        const nextX = this.x + this.velocity.x
        const nextY = this.y + this.velocity.y

        if (nextX - this.radius > 0 && nextX + this.radius < canvas.width) {
            this.x = nextX
        }
        if (nextY - this.radius > 0 && nextY + this.radius < canvas.height) {
            this.y = nextY
        }
    }
}

// Key state tracking
const keys = {
    ArrowUp:    { pressed: false },
    ArrowDown:  { pressed: false },
    ArrowLeft:  { pressed: false },
    ArrowRight: { pressed: false },
    w: { pressed: false },
    a: { pressed: false },
    s: { pressed: false },
    d: { pressed: false },
}

window.addEventListener('keydown', (e) => {
    if (keys[e.key] !== undefined) {
        keys[e.key].pressed = true
    }
})

window.addEventListener('keyup', (e) => {
    if (keys[e.key] !== undefined) {
        keys[e.key].pressed = false
    }
})
