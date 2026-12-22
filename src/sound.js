// =========================================================================
// MOTOR DE SONIDO + MELODÍA MEDIEVAL SUAVE (WEB AUDIO API - 0 KB EXTERNOS)
// =========================================================================

const MUSIC_STORAGE_KEY = 'stickman_brawl_music_enabled_v1';
const MUTE_STORAGE_KEY = 'stickman_brawl_sfx_muted_v1';

// Notas en Hz (escala D Dórico medieval: cálida y aventurera)
const NOTE = {
  D3: 146.83, F3: 174.61, G3: 196.00, A3: 220.00, C4: 261.63,
  D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00,
  B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25
};

// Patrón de 32 corcheas (4 compases de 4/4) — laúd + flauta suave
const LUTE_ARPEGGIO = [
  NOTE.D3, NOTE.A3, NOTE.F4, NOTE.A3, NOTE.D3, NOTE.A3, NOTE.E4, NOTE.A3,
  NOTE.C4, NOTE.G3, NOTE.E4, NOTE.G3, NOTE.C4, NOTE.G3, NOTE.D4, NOTE.G3,
  NOTE.G3, NOTE.D4, NOTE.B4, NOTE.D4, NOTE.A3, NOTE.E4, NOTE.C5, NOTE.E4,
  NOTE.F3, NOTE.C4, NOTE.A4, NOTE.C4, NOTE.A3, NOTE.E4, NOTE.G4, NOTE.E4
];

const FLUTE_MELODY_CALM = [
  NOTE.A4, 0, 0, NOTE.C5, NOTE.D5, 0, NOTE.C5, NOTE.A4,
  NOTE.G4, 0, NOTE.A4, 0, NOTE.E4, 0, 0, 0,
  NOTE.G4, 0, NOTE.A4, NOTE.B4, NOTE.C5, 0, NOTE.A4, 0,
  NOTE.F4, 0, NOTE.G4, 0, NOTE.E4, 0, NOTE.D4, 0
];

const FLUTE_MELODY_BATTLE = [
  NOTE.D5, 0, NOTE.C5, NOTE.A4, NOTE.D5, 0, NOTE.E5, NOTE.D5,
  NOTE.C5, 0, NOTE.B4, NOTE.G4, NOTE.A4, 0, NOTE.G4, 0,
  NOTE.B4, 0, NOTE.C5, NOTE.D5, NOTE.C5, 0, NOTE.A4, NOTE.G4,
  NOTE.A4, 0, NOTE.F4, NOTE.G4, NOTE.A4, 0, NOTE.D4, 0
];

function loadMusicPref() {
  try {
    const v = localStorage.getItem(MUSIC_STORAGE_KEY);
    return v === null ? true : v === '1';
  } catch (_) {
    return true;
  }
}

function loadMutePref() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export const Sound = {
  ctx: null,
  muted: loadMutePref(),
  musicEnabled: loadMusicPref(),
  musicMood: 'calm', // 'calm' | 'battle'
  musicGain: null,
  sfxGain: null,
  lastPlayTime: {},
  musicTimer: null,
  musicStep: 0,

  setMuted(val) {
    this.muted = Boolean(val);
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch (_) {}
    return this.muted;
  },

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.sfxGain) {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx && !this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.34 : 0.0001;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.musicEnabled && !this.musicTimer && this.ctx) {
      this.startMusic();
    }
    if (!this._visHooked && typeof document !== 'undefined') {
      this._visHooked = true;
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.ctx && this.ctx.state !== 'running') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  },

  setMusicMood(mood) {
    const next = mood === 'battle' ? 'battle' : 'calm';
    if (this.musicMood === next) return;
    this.musicMood = next;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
      this.startMusic();
    }
  },

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem(MUSIC_STORAGE_KEY, this.musicEnabled ? '1' : '0');
    } catch (_) {}
    this.syncMusicVolume();
    if (this.musicEnabled) {
      this.init();
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  },

  syncMusicVolume() {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this.musicEnabled ? 0.34 : 0.0001;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, 0.08);
  },

  startMusic() {
    if (!this.ctx || !this.musicEnabled) return;
    if (this.musicTimer) return;
    const stepMs = this.musicMood === 'battle' ? 255 : 315;
    this.syncMusicVolume();
    this.musicTimer = setInterval(() => {
      if (document.hidden || this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      this.playMusicStep(this.musicStep);
      this.musicStep = (this.musicStep + 1) % 32;
    }, stepMs);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.syncMusicVolume();
  },

  playMusicStep(step) {
    const now = this.ctx.currentTime;
    const isBattle = this.musicMood === 'battle';

    // 1. Laúd / arpa suave (triangle filtrada)
    const luteFreq = LUTE_ARPEGGIO[step];
    if (luteFreq) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(luteFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.38);
    }

    // 2. Flauta suave medieval (sine con ataque dulce)
    const melody = isBattle ? FLUTE_MELODY_BATTLE : FLUTE_MELODY_CALM;
    const fluteFreq = melody[step];
    if (fluteFreq) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fluteFreq, now);

      const dur = isBattle ? 0.34 : 0.48;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.042, now + 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // 3. Pulso suave de tambor medieval solo en combate (tiempos 1 y 3)
    if (isBattle && (step % 4 === 0)) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const accent = step % 8 === 0;
      osc.frequency.setValueAtTime(accent ? 112 : 92, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);

      g.gain.setValueAtTime(accent ? 0.075 : 0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  },

  play(type) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    // Throttle por tipo de sonido (evita saturación y clipping en combates 25v25)
    const nowMs = performance.now();
    const minGap = (type === 'win' || type === 'lose' || type === 'spawn') ? 20 : 55;
    if (this.lastPlayTime[type] && (nowMs - this.lastPlayTime[type]) < minGap) return;
    this.lastPlayTime[type] = nowMs;

    const now = this.ctx.currentTime;
    const out = this.sfxGain || this.ctx.destination;

    const singleVoice = (wave, setup) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.connect(gain);
      gain.connect(out);
      setup(osc, gain);
    };

    if (type === 'spawn') {
      singleVoice('sine', (osc, gain) => {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now); osc.stop(now + 0.09);
      });
    } else if (type === 'invalid') {
      singleVoice('sawtooth', (osc, gain) => {
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.1);
        gain.gain.setValueAtTime(0.10, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now); osc.stop(now + 0.11);
      });
    } else if (type === 'sword') {
      singleVoice('triangle', (osc, gain) => {
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.07);
        gain.gain.setValueAtTime(0.10, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.08);
      });
    } else if (type === 'shield') {
      singleVoice('square', (osc, gain) => {
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now); osc.stop(now + 0.09);
      });
    } else if (type === 'clink') {
      singleVoice('triangle', (osc, gain) => {
        osc.frequency.setValueAtTime(1250, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
        gain.gain.setValueAtTime(0.10, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.07);
      });
    } else if (type === 'whoosh') {
      singleVoice('sine', (osc, gain) => {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.24);
        gain.gain.setValueAtTime(0.10, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
      });
    } else if (type === 'arrow') {
      singleVoice('sine', (osc, gain) => {
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.07);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.08);
      });
    } else if (type === 'mage') {
      singleVoice('sawtooth', (osc, gain) => {
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.24);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
      });
    } else if (type === 'heal') {
      singleVoice('sine', (osc, gain) => {
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.16);
      });
    } else if (type === 'banner') {
      singleVoice('sawtooth', (osc, gain) => {
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
      });
    } else if (type === 'win') {
      [523, 659, 784, 1046].forEach((freq, idx) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.connect(g); g.connect(out);
        const t = now + idx * 0.1;
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.start(t); o.stop(t + 0.23);
      });
    } else if (type === 'lose') {
      [392, 349, 311, 261].forEach((freq, idx) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.connect(g); g.connect(out);
        const t = now + idx * 0.12;
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.10, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        o.start(t); o.stop(t + 0.25);
      });
    }
  }
};
