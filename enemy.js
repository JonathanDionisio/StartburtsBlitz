class Enemy {
    constructor(x, y, radius, color) {
        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.speed = 1
        this.velocity = { x: 0, y: 0 }
    }

    draw() {
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
    }

    update(player) {
        this.draw()

        // Recalculate angle toward player's current position every frame
        const angle = Math.atan2(
            player.y - this.y,
            player.x - this.x
        )

        this.velocity.x = Math.cos(angle) * this.speed
        this.velocity.y = Math.sin(angle) * this.speed

        this.x += this.velocity.x
        this.y += this.velocity.y
    }
}
