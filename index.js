console.log(gsap)
const canvas = document.querySelector('canvas')

const c = canvas.getContext('2d')


canvas.width = innerWidth
canvas.height = innerHeight

// Global mouse position in canvas coordinates — read by player.js for rotation
const mouse = { x: 0, y: 0 }

window.addEventListener('mousemove', (event) => {
    const rect   = canvas.getBoundingClientRect()
    const scaleX = canvas.width  / rect.width
    const scaleY = canvas.height / rect.height
    mouse.x = (event.clientX - rect.left) * scaleX
    mouse.y = (event.clientY - rect.top)  * scaleY
})

// Always read current canvas centre — used by init() and the resize handler
function centreX() { return canvas.width  / 2 }
function centreY() { return canvas.height / 2 }

// Resize: update canvas dimensions, keep player clamped within new bounds
window.addEventListener('resize', () => {
    // Preserve player's relative position proportionally
    const ratioX = player ? player.x / canvas.width  : 0.5
    const ratioY = player ? player.y / canvas.height : 0.5

    canvas.width  = innerWidth
    canvas.height = innerHeight

    if (player) {
        player.x = ratioX * canvas.width
        player.y = ratioY * canvas.height
    }
})

const scoreEl = document.querySelector('#scoreEl')
const startgameBtn = document.querySelector('#startGameBtn')
const modalEl = document.querySelector('#modalEl')
const bigscoreEl = document.querySelector('#bigScoreEl')



class Projectile{
    constructor(x, y, radius, color, velocity){

        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity = velocity

    }

    draw(){
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
    }
    
    update(){
        this.draw()
        this.x = this.x + this.velocity.x
        this.y = this.y + this.velocity.y
    }
}


const friction = 0.97
class Particle{
    constructor(x, y, radius, color, velocity){

        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity = velocity
        this.alpha = 1

    }

    draw(){
        c.save()
        c.globalAplha = this.alpha
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
        c.restore()
    }
    
    update(){
        this.draw()
        this.velocity.x *= friction
        this.velocity.y *= friction
        this.x = this.x + this.velocity.x
        this.y = this.y + this.velocity.y
        this.alpha -= 0.01
    }
}


let player = new Player(centreX(), centreY(), 10, 'white')
let projectiles = []
let enemies = []
let particles = []
let powerUpManager = new PowerUpManager()

function init(){
 player = new Player(centreX(), centreY(), 10, 'white')
 projectiles = []
 enemies = []
 particles = []
 powerUpManager.reset()

 score = 0
 scoreEl.innerHTML = score
 bigscoreEl.innerHTML = score
}

function spawnEnemies(){
    setInterval(()=> {
        const radius = Math.random() * (30 - 4) + 4
        let x
        let y

        if(Math.random() < 0.5){
         x = Math.random() < 0.5 ? 0 - radius : canvas.width + radius
         y = Math.random() * canvas.height 
        } else{
            x = Math.random() * canvas.width
            y = Math.random() < 0.5 ? 0 - radius : canvas.height + radius
        }
        const color = `hsl(${Math.random() * 360}, 50%, 50%)`

        enemies.push(new Enemy(x, y, radius, color))
        console.log(enemies)
    },
    1000)
}


let animationID
let score = 0
function animate(){
    animationId = requestAnimationFrame(animate)
    c.fillStyle = 'rgba(0,0,0,0.1)'
    c.fillRect(0,0,canvas.width, canvas.height)
    player.update()
    powerUpManager.update(player)
    particles.forEach((particle, index) => {
        if(particle.alpha <= 0){
                particles.splice(index, 1)
            } else {
                particle.update()
            }
        
    });


    projectiles.forEach((projectile, index) =>
        {
           projectile.update()


           //remove projectiles going out of screen
           if (projectile.x + projectile.radius < 0  ||
                projectile.x - projectile.radius > canvas.width ||
                projectile.y + projectile.radius < 0 ||
                projectile.y - projectile.radius > canvas.height
            
            ){
                setTimeout(() => {
                        projectiles.splice(index, 1)
                        }, 0);
           }
        })



        enemies.forEach((enemy, index) => {
            enemy.update(player)


                //project and player collision
                const dist=  Math.hypot(
                player.x - enemy.x, player.y - enemy.y)

                 if(dist - enemy.radius - player.radius < 1){
                        cancelAnimationFrame(animationId)
                        soundManager.playDeath()
                        modalEl.style.display = 'flex'
                        bigscoreEl.innerHTML = score
                    }
                

                    // projectile and enemy collision
                    projectiles.forEach((projectile, projectileIndex) => {
                        const dist = Math.hypot(
                            projectile.x - enemy.x, projectile.y - enemy.y)

                        if (dist - enemy.radius - projectile.radius < 1) {

                            score += 100
                            scoreEl.innerHTML = score

                            // explosion effects
                            for (let i = 0; i < enemy.radius * 2; i++) {
                                particles.push(
                                    new Particle(
                                        projectile.x, projectile.y, Math.random() * 2, enemy.color,
                                        {
                                            x: (Math.random() - 0.5) * (Math.random() * 8),
                                            y: (Math.random() - 0.5) * (Math.random() * 8)
                                        }
                                    ))
                            }

                            if (enemy.radius - 10 > 5) {
                                score += 100
                                scoreEl.innerHTML = score

                                gsap.to(enemy, { radius: enemy.radius - 10 })

                                score += 250
                                scoreEl.innerHTML = score

                                // Pierce: projectile keeps flying through shrunk enemies
                                if (!projectile.pierce) {
                                    setTimeout(() => { projectiles.splice(projectileIndex, 1) }, 0)
                                }
                            } else {
                                setTimeout(() => {
                                    enemies.splice(index, 1)
                                    soundManager.playEnemyBoom()
                                    // Pierce: only remove projectile when enemy is fully destroyed
                                    if (!projectile.pierce) {
                                        projectiles.splice(projectileIndex, 1)
                                    }
                                }, 0)
                            }
                        }
                    })
          

        });
 
    // Draw crosshair on top of everything
    gameCursor.draw()
}


addEventListener('click', (event) => {
    // Trigger crosshair beat effect and shoot sound
    gameCursor.beat()
    soundManager.playShoot()

    // Map mouse position from CSS pixels into canvas coordinate space
    const rect   = canvas.getBoundingClientRect()
    const scaleX = canvas.width  / rect.width
    const scaleY = canvas.height / rect.height
    const mouseX = (event.clientX - rect.left) * scaleX
    const mouseY = (event.clientY - rect.top)  * scaleY

    const angle = Math.atan2(
        mouseY - player.y,
        mouseX - player.x
    )

    const baseSpeed  = 5
    const baseRadius = powerUpManager.isBigger ? 14 : 5
    const baseColor  = powerUpManager.isBigger ? '#ffd56b' : 'white'

    // Helper: create one projectile at a given angle
    function makeProjectile(shootAngle) {
        const vel = {
            x: Math.cos(shootAngle) * baseSpeed,
            y: Math.sin(shootAngle) * baseSpeed
        }
        const p = new Projectile(player.x, player.y, baseRadius, baseColor, vel)
        if (powerUpManager.isPierce) p.pierce = true
        return p
    }

    if (powerUpManager.isSplit) {
        // Three projectiles spread ±20° around the aimed angle
        const spread = Math.PI / 9   // 20 degrees
        projectiles.push(makeProjectile(angle - spread))
        projectiles.push(makeProjectile(angle))
        projectiles.push(makeProjectile(angle + spread))
    } else {
        projectiles.push(makeProjectile(angle))
    }
})

startgameBtn.addEventListener('click', () =>{
    init()
    animate()
    spawnEnemies()
    modalEl.style.display = 'none'
} )
