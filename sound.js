// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — loads all game audio and exposes named play methods
// ─────────────────────────────────────────────────────────────────────────────
class SoundManager {
    constructor() {
        // ── Load all audio files ──────────────────────────────────────────────
        this._sounds = {
            // Default shoot (no active power-up)
            shoot:     this._load('./asset/audio/shoot.mp3'),

            // Variant-specific shoot sounds
            pierce:    this._load('./asset/audio/pierce.mp3'),
            split:     this._load('./asset/audio/split.mp3'),
            bigger:    this._load('./asset/audio/big.mp3'),

            // Other game events
            dash:      this._load('./asset/audio/dash.mp3'),
            enemyBoom: this._load('./asset/audio/enemy boom.mp3'),
            powerUp:   this._load('./asset/audio/power up.mp3'),
            death:     this._load('./asset/audio/death.mp3'),
        }

        // Master volume (0 – 1)
        this.volume = 0.6
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    _load(src) {
        const audio = new Audio(src)
        audio.preload = 'auto'
        return audio
    }

    // Clones the audio element so overlapping sounds play independently
    _play(key) {
        const original = this._sounds[key]
        if (!original) return

        const clone = original.cloneNode()
        clone.volume = this.volume
        clone.play().catch(() => {
            // Autoplay policy: ignore errors silently
        })
    }

    // ── Public play methods ───────────────────────────────────────────────────

    // Plays the correct shoot sound based on the active power-up variants.
    // Priority matches cursor.js: pierce > split > bigger > default
    playShoot() {
        if (powerUpManager.isPierce) {
            this._play('pierce')
        } else if (powerUpManager.isSplit) {
            this._play('split')
        } else if (powerUpManager.isBigger) {
            this._play('bigger')
        } else {
            this._play('shoot')
        }
    }

    playDash()      { this._play('dash')      }
    playEnemyBoom() { this._play('enemyBoom') }
    playPowerUp()   { this._play('powerUp')   }
    playDeath()     { this._play('death')      }
}

// Single instance used across the game
const soundManager = new SoundManager()
