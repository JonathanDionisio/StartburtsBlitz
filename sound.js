// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — loads all game audio and exposes named play methods.
// Supports separate sfxVolume (sound effects) and bgmVolume (background music).
// ─────────────────────────────────────────────────────────────────────────────
class SoundManager {
    constructor() {
        // ── Sound effects ─────────────────────────────────────────────────────
        this._sounds = {
            shoot:     this._load('./asset/audio/shoot.mp3'),
            pierce:    this._load('./asset/audio/pierce.mp3'),
            split:     this._load('./asset/audio/split.mp3'),
            bigger:    this._load('./asset/audio/big.mp3'),
            dash:      this._load('./asset/audio/dash.mp3'),
            enemyBoom: this._load('./asset/audio/enemy boom.mp3'),
            powerUp:   this._load('./asset/audio/power up.mp3'),
            death:     this._load('./asset/audio/death.mp3'),
        }

        // ── Background music ──────────────────────────────────────────────────
        this._bgm = new Audio('./asset/audio/bgm.mp3')
        this._bgm.loop    = true
        this._bgm.preload = 'auto'

        // ── Volume levels (0 – 1) ─────────────────────────────────────────────
        this._sfxVolume = 0.6
        this._bgmVolume = 0.6

        this._bgm.volume = this._bgmVolume
    }

    // ── Volume getters / setters ──────────────────────────────────────────────

    get sfxVolume() { return this._sfxVolume }
    set sfxVolume(v) {
        this._sfxVolume = Math.min(1, Math.max(0, v))
    }

    get bgmVolume() { return this._bgmVolume }
    set bgmVolume(v) {
        this._bgmVolume = Math.min(1, Math.max(0, v))
        this._bgm.volume = this._bgmVolume
    }

    // ── BGM controls ──────────────────────────────────────────────────────────

    startBGM() {
        this._bgm.currentTime = 0
        this._bgm.play().catch(() => {
            // Autoplay policy: browser may block until first user gesture — ignore
        })
    }

    stopBGM() {
        this._bgm.pause()
        this._bgm.currentTime = 0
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
        clone.volume = this._sfxVolume
        clone.play().catch(() => {})
    }

    // ── Public SFX play methods ───────────────────────────────────────────────

    // Priority: pierce > split > bigger > default shoot
    playShoot() {
        if (powerUpManager.isPierce)      { this._play('pierce')  }
        else if (powerUpManager.isSplit)  { this._play('split')   }
        else if (powerUpManager.isBigger) { this._play('bigger')  }
        else                              { this._play('shoot')   }
    }

    playDash()      { this._play('dash')      }
    playEnemyBoom() { this._play('enemyBoom') }
    playPowerUp()   { this._play('powerUp')   }
    playDeath()     { this._play('death')     }
}

// Single instance used across the game
const soundManager = new SoundManager()
