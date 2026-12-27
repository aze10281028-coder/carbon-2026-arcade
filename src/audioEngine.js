// 8-Bit Chiptune Synthesizer + Arcade Announcer Audio Engine
// Pure Web Audio API + Pre-rendered retro bitcrushed arcade voice stings

class ArcadeAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.voiceBuffers = {};
    this.voiceLoaded = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.voiceLoaded) {
      this.voiceLoaded = true;
      this.preloadVoices();
    }
  }

  async preloadVoices() {
    const names = ['unbelievable', 'godlike', 'perfect', 'combo', 'warning', 'human', 'bling'];
    await Promise.all(
      names.map(async (name) => {
        try {
          const res = await fetch(`./sfx/${name}.mp3`);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (this.ctx) {
            this.voiceBuffers[name] = await this.ctx.decodeAudioData(arr);
          }
        } catch {
          // Graceful fallback if voice clip unavailable
        }
      })
    );
  }

  playVoice(name, volume = 0.85) {
    if (this.muted || !this.ctx) return;
    const buf = this.voiceBuffers[name];
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  playTone(freq, duration, type = 'square', volume = 0.14, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, volume = 0.18, delay = 0, highpass = 800) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  // Crisp NES button click
  playClick() {
    this.init();
    this.playTone(880, 0.045, 'square', 0.12);
    this.playTone(1320, 0.045, 'square', 0.1, 0.035);
  }

  // Rising-pitch smash tap for the 99% Boss Shield Break!
  playSmashTap(step = 1) {
    this.init();
    const base = 440 * Math.pow(1.16, step);
    this.playTone(base, 0.08, 'square', 0.18, 0, base * 1.35);
    this.playTone(base * 0.5, 0.09, 'triangle', 0.16);
    this.playNoise(0.06, 0.18, 0, 1400);
  }

  // Retro keyboard type blip
  playType() {
    this.init();
    const f = 520 + Math.random() * 260;
    this.playTone(f, 0.03, 'square', 0.07);
  }

  // Bling-Bling coin / sparkle arpeggio!
  playBling(withVoice = false) {
    this.init();
    const notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0];
    notes.forEach((n, i) => {
      this.playTone(n, 0.11, 'square', 0.13, i * 0.048);
      this.playTone(n * 0.5, 0.11, 'triangle', 0.12, i * 0.048);
    });
    if (withVoice) {
      setTimeout(() => this.playVoice('bling', 0.8), 80);
    }
  }

  // Combo / Stage Clear fanfare (escalates with combo)
  playStagePass(callout = 'UNBELIEVABLE', combo = 1) {
    this.init();
    const shift = Math.pow(1.06, Math.min(combo, 6));
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, idx) => {
      this.playTone(f * shift, 0.1, 'square', 0.13, idx * 0.055);
      this.playTone(f * 0.5 * shift, 0.12, 'triangle', 0.12, idx * 0.055);
    });
    this.playNoise(0.08, 0.12, 0.22, 3000);

    const voiceMap = {
      UNBELIEVABLE: 'unbelievable',
      GODLIKE: 'godlike',
      PERFECT: 'perfect',
      COMBO: 'combo',
      'BLING BLING': 'bling',
    };
    const vKey = voiceMap[callout] || 'unbelievable';
    setTimeout(() => this.playVoice(vKey, 0.9), 120);
  }

  // AI-detected red siren alarm
  playAlarm(withVoice = true) {
    this.init();
    for (let i = 0; i < 3; i++) {
      this.playTone(740, 0.14, 'sawtooth', 0.16, i * 0.22, 420);
      this.playTone(370, 0.14, 'square', 0.12, i * 0.22, 210);
    }
    this.playNoise(0.18, 0.16, 0.05, 1200);
    if (withVoice) {
      setTimeout(() => this.playVoice('warning', 0.9), 160);
    }
  }

  // AI-flavor penalty / robot buzz
  playAiBuzz() {
    this.init();
    this.playTone(260, 0.14, 'sawtooth', 0.15, 0, 150);
    this.playTone(190, 0.18, 'square', 0.15, 0.12, 110);
    this.playNoise(0.1, 0.14, 0.08, 600);
  }

  // 99% freeze glitch sound
  playGlitch99() {
    this.init();
    const freqs = [920, 210, 1180, 180, 860, 140, 1340, 120];
    freqs.forEach((f, i) => {
      this.playTone(f, 0.05, 'sawtooth', 0.15, i * 0.055);
    });
    this.playNoise(0.28, 0.18, 0.1, 900);
    setTimeout(() => this.playVoice('warning', 0.85), 250);
  }

  // 100% Danmaku explosion + Epic Arcade Victory Fanfare!
  playUltimateVictory() {
    this.init();
    // Big 8-bit explosion
    this.playTone(160, 0.45, 'sawtooth', 0.22, 0, 32);
    this.playNoise(0.55, 0.28, 0, 200);

    // Sparkling bling cascade
    const sparkle = [1046.5, 1318.5, 1568, 2093, 1568, 2093, 2637];
    sparkle.forEach((f, i) => {
      this.playTone(f, 0.12, 'square', 0.14, 0.22 + i * 0.065);
      this.playTone(f * 0.5, 0.14, 'triangle', 0.14, 0.22 + i * 0.065);
    });

    // Final triumphant chord
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      this.playTone(f, 0.65, 'square', 0.1, 0.72);
    });

    setTimeout(() => this.playVoice('human', 0.95), 320);
  }

  // Upbeat 8-bit chiptune arcade BGM loop (140 BPM)
  startBGM() {
    this.init();
    if (this.bgmPlaying) return;
    this.bgmPlaying = true;
    const lead = [
      523.25, 0, 659.25, 783.99, 1046.5, 0, 783.99, 659.25,
      587.33, 0, 698.46, 880.0, 987.77, 0, 880.0, 783.99,
      659.25, 0, 783.99, 1046.5, 1174.66, 0, 1046.5, 880.0,
      783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
    ];
    const bass = [
      130.81, 130.81, 196.0, 130.81, 130.81, 130.81, 196.0, 164.81,
      146.83, 146.83, 220.0, 146.83, 196.0, 196.0, 246.94, 196.0,
      164.81, 164.81, 246.94, 164.81, 174.61, 174.61, 261.63, 174.61,
      196.0, 196.0, 146.83, 196.0, 130.81, 130.81, 196.0, 130.81,
    ];

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmPlaying || !this.ctx) return;
      const i = this.bgmStep % lead.length;
      if (lead[i] > 0) {
        this.playTone(lead[i], 0.1, 'square', 0.042);
      }
      if (bass[i] > 0) {
        this.playTone(bass[i], 0.11, 'triangle', 0.06);
      }
      if (i % 4 === 2) {
        this.playNoise(0.035, 0.03, 0, 4500);
      }
      this.bgmStep++;
    }, 118);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

export const audioEngine = new ArcadeAudioEngine();
