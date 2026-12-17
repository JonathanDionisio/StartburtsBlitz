console.log(gsap)
const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')

canvas.width  = innerWidth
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

// Always read current canvas centre
function centreX() { return canvas.width  / 2 }
function centreY() { return canvas.height / 2 }

// Resize: update canvas dimensions, keep player clamped within new bounds
window.addEventListener('resize', () => {
    const ratioX = player ? player.x / canvas.width  : 0.5
    const ratioY = player ? player.y / canvas.height : 0.5

    canvas.width  = innerWidth
    canvas.height = innerHeight

    if (player) {
        player.x = ratioX * canvas.width
        player.y = ratioY * canvas.height
    }
})

// ── DOM references ────────────────────────────────────────────────────────────
const scoreEl              = document.querySelector('#scoreEl')
const scoreElWrap          = document.querySelector('#scoreEl-wrap')
const mainMenuEl           = document.querySelector('#mainMenuEl')
const modalEl              = document.querySelector('#modalEl')
const bigscoreEl           = document.querySelector('#bigScoreEl')
const scoreboardEl         = document.querySelector('#scoreboardEl')
const saveScoreEl          = document.querySelector('#saveScoreEl')
const audioOptionsEl       = document.querySelector('#audioOptionsEl')
const pauseEl              = document.querySelector('#pauseEl')
const howToPlayEl          = document.querySelector('#howToPlayEl')
const scoreList            = document.querySelector('#scoreList')

const startGameBtn         = document.querySelector('#startGameBtn')
const openScoreboardBtn    = document.querySelector('#openScoreboardBtn')
const openAudioBtn         = document.querySelector('#openAudioBtn')

const restartBtn           = document.querySelector('#restartBtn')
const gameOverScoreboardBtn= document.querySelector('#gameOverScoreboardBtn')
const gameOverMenuBtn      = document.querySelector('#gameOverMenuBtn')

const resumeBtn            = document.querySelector('#resumeBtn')
const pauseAudioBtn        = document.querySelector('#pauseAudioBtn')
const pauseMenuBtn         = document.querySelector('#pauseMenuBtn')

const howToPlayBtn         = document.querySelector('#howToPlayBtn')
const closeHowToPlayBtn    = document.querySelector('#closeHowToPlayBtn')

const closeScoreboardBtn   = document.querySelector('#closeScoreboardBtn')
const closeAudioBtn        = document.querySelector('#closeAudioBtn')

const playerNameInput      = document.querySelector('#playerNameInput')
const nameError            = document.querySelector('#nameError')
const saveScoreSubtitle    = document.querySelector('#saveScoreSubtitle')
const confirmSaveBtn       = document.querySelector('#confirmSaveBtn')
const cancelSaveBtn        = document.querySelector('#cancelSaveBtn')

const bgmSlider            = document.querySelector('#bgmSlider')
const sfxSlider            = document.querySelector('#sfxSlider')
const bgmPct               = document.querySelector('#bgmPct')
const sfxPct               = document.querySelector('#sfxPct')

// ── Scoreboard helpers (localStorage) ────────────────────────────────────────
const SCORE_KEY = 'spacer_scores'

function loadScores() {
    try {
        const raw = JSON.parse(localStorage.getItem(SCORE_KEY)) || []
        // Migrate legacy plain-number entries to { name, score } objects
        return raw.map(entry =>
            typeof entry === 'number'
                ? { name: 'Unknown', score: entry }
                : entry
        )
    } catch {
        return []
    }
}

// Save a named entry; keeps top 10 by score descending
function saveScore(name, value) {
    const scores = loadScores()
    scores.push({ name, score: value })
    scores.sort((a, b) => b.score - a.score)
    const top10 = scores.slice(0, 10)
    localStorage.setItem(SCORE_KEY, JSON.stringify(top10))
    return top10
}

function renderScoreboard() {
    const scores = loadScores()
    if (scores.length === 0) {
        scoreList.innerHTML = '<li style="justify-content:center;color:#6b7280">No scores yet</li>'
        return
    }
    scoreList.innerHTML = scores.map((entry, i) =>
        `<li>
            <span class="rank">#${i + 1}</span>
            <span>${i === 0 ? '👑 ' : ''}<strong>${entry.name || 'Unknown'}</strong></span>
            <span class="val">${entry.score.toLocaleString()}</span>
        </li>`
    ).join('')
}

// ── Panel navigation helpers ──────────────────────────────────────────────────
// Tracks which panel was open before scoreboard/audio so we can go back
let _prevPanel = null

function showPanel(el) {
    mainMenuEl.style.display     = 'none'
    modalEl.style.display        = 'none'
    scoreboardEl.style.display   = 'none'
    saveScoreEl.style.display    = 'none'
    audioOptionsEl.style.display = 'none'
    pauseEl.style.display        = 'none'
    howToPlayEl.style.display    = 'none'

    if (el) {
        // Hide the score HUD when any panel is shown
        scoreElWrap.style.display = 'none'
        // Only blank the canvas when NOT pausing — paused state keeps the
        // frozen game visible behind the overlay for context
        if (el !== pauseEl) {
            c.clearRect(0, 0, canvas.width, canvas.height)
        }
        el.style.display = 'flex'
    } else {
        // No panel — gameplay active, show the score HUD
        scoreElWrap.style.display = 'block'
    }
}

function openScoreboard(fromPanel) {
    _prevPanel = fromPanel || null
    renderScoreboard()
    showPanel(scoreboardEl)
}

function openAudio(fromPanel) {
    _prevPanel = fromPanel || null
    showPanel(audioOptionsEl)
}

function openSaveScore() {
    // Pre-fill subtitle with current score, clear previous input/errors
    saveScoreSubtitle.textContent = `${score.toLocaleString()} points`
    playerNameInput.value = ''
    nameError.textContent = ''
    showPanel(saveScoreEl)
    playerNameInput.focus()
}

function closeOverlay() {
    if (_prevPanel) {
        showPanel(_prevPanel)
    } else {
        showPanel(mainMenuEl)
    }
}

// ── Name input validation ─────────────────────────────────────────────────────
// Block spaces as the user types
playerNameInput.addEventListener('keydown', (e) => {
    if (e.key === ' ') e.preventDefault()
})

// Strip any pasted spaces and enforce uppercase display
playerNameInput.addEventListener('input', () => {
    playerNameInput.value = playerNameInput.value.replace(/\s/g, '').toUpperCase()
    nameError.textContent = ''
})

// ── Save-score panel buttons ──────────────────────────────────────────────────
confirmSaveBtn.addEventListener('click', () => {
    const name = playerNameInput.value.trim()
    if (name.length === 0) {
        nameError.textContent = 'Please enter a name.'
        return
    }
    playerNameInput.blur()
    saveScore(name, score)
    openScoreboard(null)
})

cancelSaveBtn.addEventListener('click', () => {
    playerNameInput.blur()
    showPanel(modalEl)
})

// ── Audio slider wiring ───────────────────────────────────────────────────────
bgmSlider.addEventListener('input', () => {
    const v = bgmSlider.value / 100
    soundManager.bgmVolume = v
    bgmPct.textContent = `${bgmSlider.value}%`
})

sfxSlider.addEventListener('input', () => {
    const v = sfxSlider.value / 100
    soundManager.sfxVolume = v
    sfxPct.textContent = `${sfxSlider.value}%`
})

// ── Main menu buttons ─────────────────────────────────────────────────────────
startGameBtn.addEventListener('click', () => {
    startGame()
})

openScoreboardBtn.addEventListener('click', () => {
    openScoreboard(mainMenuEl)
})

openAudioBtn.addEventListener('click', () => {
    openAudio(mainMenuEl)
})

howToPlayBtn.addEventListener('click', () => {
    _prevPanel = mainMenuEl
    showPanel(howToPlayEl)
})

closeHowToPlayBtn.addEventListener('click', () => {
    showPanel(mainMenuEl)
})

// ── Game-over modal buttons ───────────────────────────────────────────────────
restartBtn.addEventListener('click', () => {
    startGame()
})

gameOverScoreboardBtn.addEventListener('click', () => {
    openSaveScore()
})

gameOverMenuBtn.addEventListener('click', () => {
    showPanel(mainMenuEl)
    soundManager.stopBGM()
})

// ── Scoreboard / audio close buttons ─────────────────────────────────────────
closeScoreboardBtn.addEventListener('click', closeOverlay)
closeAudioBtn.addEventListener('click', closeOverlay)

// ── Pause / resume ────────────────────────────────────────────────────────────
let isPaused = false

function pauseGame() {
    if (!animationId) return   // no game running
    isPaused = true
    cancelAnimationFrame(animationId)
    animationId = null
    clearInterval(enemyInterval)
    enemyInterval = null
    soundManager._bgm.pause()
    // Clear all held keys so nothing fires on resume
    Object.keys(keys).forEach(k => { keys[k].pressed = false })
    showPanel(pauseEl)
}

function resumeGame() {
    if (!isPaused) return
    isPaused = false
    showPanel(null)
    soundManager._bgm.play().catch(() => {})
    animate()
    spawnEnemies()
}

resumeBtn.addEventListener('click', resumeGame)

pauseAudioBtn.addEventListener('click', () => {
    openAudio(pauseEl)
})

pauseMenuBtn.addEventListener('click', () => {
    isPaused = false
    soundManager.stopBGM()
    showPanel(mainMenuEl)
})

// Escape toggles pause — only during active gameplay or while paused
window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    if (isPaused) {
        resumeGame()
    } else if (animationId !== null) {
        pauseGame()
    }
})

// ── Game classes ──────────────────────────────────────────────────────────────
class Projectile {
    constructor(x, y, radius, color, velocity) {
        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity = velocity
    }

    draw() {
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
    }

    update() {
        this.draw()
        this.x += this.velocity.x
        this.y += this.velocity.y
    }
}

const friction = 0.97
class Particle {
    constructor(x, y, radius, color, velocity) {
        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity = velocity
        this.alpha = 1
    }

    draw() {
        c.save()
        c.globalAlpha = this.alpha
        c.beginPath()
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false)
        c.fillStyle = this.color
        c.fill()
        c.restore()
    }

    update() {
        this.draw()
        this.velocity.x *= friction
        this.velocity.y *= friction
        this.x += this.velocity.x
        this.y += this.velocity.y
        this.alpha -= 0.01
    }
}

// ── Game state ────────────────────────────────────────────────────────────────
let player        = new Player(centreX(), centreY(), 10, 'white')
let projectiles   = []
let enemies       = []
let particles     = []
let powerUpManager = new PowerUpManager()
let score         = 0
let animationId
let enemyInterval

function init() {
    // Cancel any running loops from a previous game before resetting state
    cancelAnimationFrame(animationId)
    clearInterval(enemyInterval)
    animationId = null
    enemyInterval = null

    player        = new Player(centreX(), centreY(), 10, 'white')
    projectiles   = []
    enemies       = []
    particles     = []
    powerUpManager.reset()
    score         = 0
    scoreEl.innerHTML = score
    bigscoreEl.innerHTML = score

    // Clear any keys that were held at the moment the previous game ended
    Object.keys(keys).forEach(k => { keys[k].pressed = false })
}

// ── Start / stop game ─────────────────────────────────────────────────────────
function startGame() {
    init()
    playerNameInput.blur()   // ensure the name field never holds focus during play
    showPanel(null)
    animate()
    spawnEnemies()
    soundManager.startBGM()
}

function endGame() {
    cancelAnimationFrame(animationId)
    clearInterval(enemyInterval)
    soundManager.stopBGM()
    bigscoreEl.innerHTML = score
    showPanel(modalEl)
}

// ── Enemy spawner ─────────────────────────────────────────────────────────────
function spawnEnemies() {
    enemyInterval = setInterval(() => {
        const radius = Math.random() * (30 - 4) + 4
        let x, y

        if (Math.random() < 0.5) {
            x = Math.random() < 0.5 ? 0 - radius : canvas.width + radius
            y = Math.random() * canvas.height
        } else {
            x = Math.random() * canvas.width
            y = Math.random() < 0.5 ? 0 - radius : canvas.height + radius
        }

        const color = `hsl(${Math.random() * 360}, 50%, 50%)`
        enemies.push(new Enemy(x, y, radius, color))
    }, 1000)
}

// ── Main animation loop ───────────────────────────────────────────────────────
function animate() {
    animationId = requestAnimationFrame(animate)
    c.fillStyle = 'rgba(0,0,0,0.1)'
    c.fillRect(0, 0, canvas.width, canvas.height)

    player.update()
    powerUpManager.update(player)

    // Particles
    particles.forEach((particle, index) => {
        if (particle.alpha <= 0) {
            particles.splice(index, 1)
        } else {
            particle.update()
        }
    })

    // Projectiles
    projectiles.forEach((projectile, index) => {
        projectile.update()
        if (
            projectile.x + projectile.radius < 0 ||
            projectile.x - projectile.radius > canvas.width ||
            projectile.y + projectile.radius < 0 ||
            projectile.y - projectile.radius > canvas.height
        ) {
            setTimeout(() => { projectiles.splice(index, 1) }, 0)
        }
    })

    // Enemies
    enemies.forEach((enemy, index) => {
        enemy.update(player)

        // Enemy hits player
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y)
        if (distToPlayer - enemy.radius - player.radius < 1) {
            cancelAnimationFrame(animationId)
            clearInterval(enemyInterval)
            soundManager.playDeath()
            _triggerPlayerDeath()
        }

        // Projectile hits enemy
        projectiles.forEach((projectile, projectileIndex) => {
            const dist = Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y)

            if (dist - enemy.radius - projectile.radius < 1) {
                score += 100
                scoreEl.innerHTML = score

                // Explosion particles
                for (let i = 0; i < enemy.radius * 2; i++) {
                    particles.push(new Particle(
                        projectile.x, projectile.y,
                        Math.random() * 2, enemy.color,
                        {
                            x: (Math.random() - 0.5) * (Math.random() * 8),
                            y: (Math.random() - 0.5) * (Math.random() * 8)
                        }
                    ))
                }

                if (enemy.radius - 10 > 5) {
                    score += 350
                    scoreEl.innerHTML = score
                    gsap.to(enemy, { radius: enemy.radius - 10 })
                    if (!projectile.pierce) {
                        setTimeout(() => { projectiles.splice(projectileIndex, 1) }, 0)
                    }
                } else {
                    setTimeout(() => {
                        enemies.splice(index, 1)
                        soundManager.playEnemyBoom()
                        if (!projectile.pierce) {
                            projectiles.splice(projectileIndex, 1)
                        }
                    }, 0)
                }
            }
        })
    })

    // Crosshair always on top
    gameCursor.draw()
}

// ── Player death explosion ────────────────────────────────────────────────────
function _triggerPlayerDeath() {
    const deathParticles = []
    for (let i = 0; i < 120; i++) {
        deathParticles.push(new Particle(
            player.x, player.y,
            Math.random() * 3 + 1,
            `hsl(${Math.random() * 60}, 100%, 65%)`,
            {
                x: (Math.random() - 0.5) * (Math.random() * 14),
                y: (Math.random() - 0.5) * (Math.random() * 14)
            }
        ))
    }

    function explodeLoop() {
        c.fillStyle = 'rgba(0,0,0,0.1)'
        c.fillRect(0, 0, canvas.width, canvas.height)

        for (let i = deathParticles.length - 1; i >= 0; i--) {
            if (deathParticles[i].alpha <= 0) {
                deathParticles.splice(i, 1)
            } else {
                deathParticles[i].update()
            }
        }

        if (deathParticles.length > 0) {
            requestAnimationFrame(explodeLoop)
        } else {
            bigscoreEl.innerHTML = score
            showPanel(modalEl)
        }
    }

    requestAnimationFrame(explodeLoop)
}

// ── Shoot on click ────────────────────────────────────────────────────────────
addEventListener('click', (event) => {
    // Only shoot when no panel is visible
    function isVisible(el) {
        return el.style.display !== 'none' && el.style.display !== ''
    }
    if (
        isVisible(mainMenuEl)    ||
        isVisible(modalEl)       ||
        isVisible(scoreboardEl)  ||
        isVisible(saveScoreEl)   ||
        isVisible(pauseEl)       ||
        isVisible(howToPlayEl)   ||
        isVisible(audioOptionsEl)
    ) return

    gameCursor.beat()
    soundManager.playShoot()

    const rect   = canvas.getBoundingClientRect()
    const scaleX = canvas.width  / rect.width
    const scaleY = canvas.height / rect.height
    const mouseX = (event.clientX - rect.left) * scaleX
    const mouseY = (event.clientY - rect.top)  * scaleY

    const angle = Math.atan2(mouseY - player.y, mouseX - player.x)

    const baseSpeed  = 5
    const baseRadius = powerUpManager.isBigger ? 14 : 5
    const baseColor  = powerUpManager.isBigger ? '#ffd56b' : 'white'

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
        const spread = Math.PI / 9
        projectiles.push(makeProjectile(angle - spread))
        projectiles.push(makeProjectile(angle))
        projectiles.push(makeProjectile(angle + spread))
    } else {
        projectiles.push(makeProjectile(angle))
    }
})
