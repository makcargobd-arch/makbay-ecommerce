// Controller for homepage hero background music:
// - Plays custom uploaded/URL audio track when configured in Admin.
// - Otherwise plays a full multi-instrument Web Audio country band arrangement
//   (Acoustic Guitar + Country Fiddle + Banjo + Upright Bass + Brush Percussion)
//   of "Take Me Home, Country Roads" automatically on site open.

export interface HeroMusicState {
  isPlaying: boolean;
  isMuted: boolean;
  needsInteraction: boolean;
}

type Listener = (state: HeroMusicState) => void;

const STORAGE_MUTED_KEY = 'makbay_hero_music_muted';

interface BandStep {
  melody?: number;
  harmony?: number;
  bass?: number;
  chord?: number[];
  banjo?: number[];
  drum?: 'kick' | 'brush' | 'both';
  dur: number;
  gap: number;
  accent?: boolean;
}

// Note frequencies (Hz) in G Major (Key of G)
const N = {
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
};

const CHORD_G = [N.G3, N.B3, N.D4];
const CHORD_EM = [N.E3, N.G3, N.B3];
const CHORD_D = [N.D3, N.A3, N.D4, N.Fs4];
const CHORD_C = [N.C3, N.G3, N.C4, N.E4];
const CHORD_F = [N.C3, N.A3, N.C4, N.D4]; // gentle passing color

// Full song arrangement: Intro -> Verse -> Chorus -> Bridge -> Chorus Outro
const FULL_COUNTRY_SONG: BandStep[] = [
  // === INTRO: Acoustic Guitar & Banjo Pick Roll ===
  { bass: N.G2, chord: CHORD_G, banjo: [N.G4, N.B4, N.D5], drum: 'kick', dur: 0.65, gap: 0.36 },
  { melody: N.G4, chord: [N.B3, N.D4], banjo: [N.B4, N.D5], drum: 'brush', dur: 0.45, gap: 0.36 },
  { bass: N.D3, chord: CHORD_G, banjo: [N.D5, N.G5], drum: 'kick', dur: 0.65, gap: 0.38 },
  { melody: N.A4, chord: [N.B3, N.D4], drum: 'brush', dur: 0.55, gap: 0.44 },

  // === VERSE PART 1: "Almost heaven, West Virginia..." (G -> Em) ===
  { melody: N.G4, harmony: N.B3, bass: N.G2, chord: CHORD_G, banjo: [N.D5, N.G4], drum: 'kick', dur: 0.55, gap: 0.36 },
  { melody: N.A4, drum: 'brush', dur: 0.38, gap: 0.34 },
  { melody: N.B4, harmony: N.D4, bass: N.D3, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'kick', dur: 0.95, gap: 0.72, accent: true },
  { melody: N.B4, bass: N.E3, chord: CHORD_EM, drum: 'brush', dur: 0.40, gap: 0.34 },
  { melody: N.A4, harmony: N.B3, banjo: [N.G4, N.B4], drum: 'kick', dur: 0.45, gap: 0.34 },
  { melody: N.G4, harmony: N.B3, bass: N.B2, chord: CHORD_EM, drum: 'brush', dur: 0.55, gap: 0.40 },
  { melody: N.A4, harmony: N.E4, banjo: [N.E4, N.B4], drum: 'kick', dur: 0.90, gap: 0.68 },

  // "...Blue Ridge Mountains, Shenandoah River" (D -> C -> G)
  { melody: N.B4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, banjo: [N.A4, N.D5], drum: 'kick', dur: 0.50, gap: 0.34 },
  { melody: N.A4, drum: 'brush', dur: 0.40, gap: 0.34 },
  { melody: N.G4, harmony: N.D4, bass: N.A2, chord: CHORD_D, banjo: [N.Fs4, N.A4], drum: 'kick', dur: 0.85, gap: 0.64 },
  { melody: N.E4, harmony: N.C4, bass: N.C3, chord: CHORD_C, drum: 'brush', dur: 0.42, gap: 0.34 },
  { melody: N.G4, harmony: N.C4, banjo: [N.C5, N.E5], drum: 'kick', dur: 0.48, gap: 0.36 },
  { melody: N.A4, harmony: N.E4, bass: N.G2, chord: CHORD_G, drum: 'brush', dur: 0.50, gap: 0.36 },
  { melody: N.G4, harmony: N.B3, bass: N.D3, chord: CHORD_G, banjo: [N.D5, N.G4, N.B4], drum: 'both', dur: 1.05, gap: 0.82, accent: true },

  // === VERSE PART 2: "Life is old there, older than the trees..." ===
  { melody: N.G4, harmony: N.B3, bass: N.G2, chord: CHORD_G, banjo: [N.D5, N.G4], drum: 'kick', dur: 0.55, gap: 0.36 },
  { melody: N.A4, drum: 'brush', dur: 0.38, gap: 0.34 },
  { melody: N.B4, harmony: N.D4, bass: N.D3, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'kick', dur: 0.92, gap: 0.70, accent: true },
  { melody: N.B4, bass: N.E3, chord: CHORD_EM, drum: 'brush', dur: 0.42, gap: 0.34 },
  { melody: N.A4, harmony: N.E4, banjo: [N.G4, N.B4], drum: 'kick', dur: 0.46, gap: 0.34 },
  { melody: N.G4, harmony: N.B3, bass: N.B2, chord: CHORD_EM, drum: 'brush', dur: 0.56, gap: 0.40 },
  { melody: N.A4, harmony: N.E4, banjo: [N.E4, N.B4], drum: 'kick', dur: 0.90, gap: 0.68 },

  // "...younger than the mountains, growin' like a breeze"
  { melody: N.B4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, banjo: [N.A4, N.D5], drum: 'kick', dur: 0.48, gap: 0.34 },
  { melody: N.D5, harmony: N.Fs4, drum: 'brush', dur: 0.44, gap: 0.34 },
  { melody: N.B4, harmony: N.D4, bass: N.A2, chord: CHORD_D, banjo: [N.Fs4, N.A4], drum: 'kick', dur: 0.72, gap: 0.54 },
  { melody: N.A4, harmony: N.C4, bass: N.C3, chord: CHORD_C, drum: 'brush', dur: 0.44, gap: 0.34 },
  { melody: N.G4, harmony: N.E4, banjo: [N.G4, N.C5], drum: 'kick', dur: 0.52, gap: 0.38 },
  { melody: N.G4, harmony: N.B3, bass: N.G2, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'both', dur: 1.0, gap: 0.78, accent: true },

  // === CHORUS: "Country roads, take me home, to the place I belong..." ===
  { melody: N.G4, harmony: N.B3, bass: N.G2, chord: CHORD_G, banjo: [N.G4, N.B4, N.D5], drum: 'both', dur: 0.85, gap: 0.44, accent: true }, // Coun-
  { melody: N.A4, harmony: N.D4, drum: 'brush', dur: 0.55, gap: 0.36 }, // -try
  { melody: N.B4, harmony: N.D4, bass: N.D3, chord: CHORD_G, banjo: [N.D5, N.G5], drum: 'kick', dur: 1.15, gap: 0.88, accent: true }, // roads

  { melody: N.D5, harmony: N.B4, bass: N.E3, chord: CHORD_EM, banjo: [N.B4, N.E5], drum: 'both', dur: 0.62, gap: 0.38, accent: true }, // take
  { melody: N.B4, harmony: N.G4, drum: 'brush', dur: 0.52, gap: 0.36 }, // me
  { melody: N.A4, harmony: N.E4, bass: N.B2, chord: CHORD_EM, banjo: [N.G4, N.B4], drum: 'kick', dur: 1.08, gap: 0.84, accent: true }, // home

  { melody: N.A4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, banjo: [N.A4, N.D5], drum: 'both', dur: 0.52, gap: 0.34 }, // to
  { melody: N.B4, harmony: N.Fs4, drum: 'brush', dur: 0.52, gap: 0.34 }, // the
  { melody: N.A4, harmony: N.D4, bass: N.A2, chord: CHORD_D, banjo: [N.Fs4, N.A4], drum: 'kick', dur: 0.70, gap: 0.46 }, // place
  { melody: N.G4, drum: 'brush', dur: 0.48, gap: 0.32 }, // I

  { melody: N.G4, harmony: N.E4, bass: N.C3, chord: CHORD_C, banjo: [N.C5, N.E5], drum: 'both', dur: 0.62, gap: 0.38 }, // be-
  { melody: N.B4, harmony: N.G4, drum: 'brush', dur: 0.62, gap: 0.38 }, // -long
  { melody: N.D5, harmony: N.G4, bass: N.G2, chord: CHORD_C, banjo: [N.C5, N.E5, N.G5], drum: 'kick', dur: 1.15, gap: 0.88, accent: true },

  // "...West Virginia, mountain mama, take me home, country roads"
  { melody: N.E5, harmony: N.B4, bass: N.G2, chord: CHORD_G, banjo: [N.B4, N.D5, N.G5], drum: 'both', dur: 0.85, gap: 0.48, accent: true }, // West
  { melody: N.E5, harmony: N.B4, drum: 'brush', dur: 0.52, gap: 0.34 }, // Vir-
  { melody: N.D5, harmony: N.B4, bass: N.D3, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'kick', dur: 0.56, gap: 0.36 }, // -gin-
  { melody: N.B4, harmony: N.G4, drum: 'brush', dur: 0.92, gap: 0.72 }, // -ia

  { melody: N.D5, harmony: N.A4, bass: N.D3, chord: CHORD_D, banjo: [N.A4, N.D5], drum: 'both', dur: 0.56, gap: 0.36, accent: true }, // moun-
  { melody: N.B4, harmony: N.Fs4, drum: 'brush', dur: 0.52, gap: 0.34 }, // -tain
  { melody: N.A4, harmony: N.Fs4, bass: N.A2, chord: CHORD_D, banjo: [N.Fs4, N.A4], drum: 'kick', dur: 0.56, gap: 0.36 }, // ma-
  { melody: N.G4, harmony: N.D4, drum: 'brush', dur: 0.92, gap: 0.72 }, // -ma

  { melody: N.A4, harmony: N.E4, bass: N.C3, chord: CHORD_C, banjo: [N.C5, N.E5], drum: 'both', dur: 0.62, gap: 0.38, accent: true }, // take
  { melody: N.B4, harmony: N.G4, drum: 'brush', dur: 0.62, gap: 0.38 }, // me
  { melody: N.A4, harmony: N.E4, bass: N.G2, chord: CHORD_C, banjo: [N.G4, N.C5], drum: 'kick', dur: 0.96, gap: 0.74 }, // home

  { melody: N.G4, harmony: N.B3, bass: N.G2, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'both', dur: 0.62, gap: 0.38, accent: true }, // coun-
  { melody: N.A4, harmony: N.D4, drum: 'brush', dur: 0.62, gap: 0.38 }, // -try
  { melody: N.G4, harmony: N.D4, bass: N.D3, chord: CHORD_G, banjo: [N.G4, N.B4, N.D5, N.G5], drum: 'both', dur: 1.35, gap: 1.05, accent: true }, // roads

  // === BRIDGE: "I hear her voice in the mornin' hour she calls me..." ===
  { melody: N.B4, harmony: N.G4, bass: N.E3, chord: CHORD_EM, banjo: [N.E4, N.B4], drum: 'kick', dur: 0.50, gap: 0.34 },
  { melody: N.A4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, drum: 'brush', dur: 0.50, gap: 0.34 },
  { melody: N.G4, harmony: N.D4, bass: N.G2, chord: CHORD_G, banjo: [N.B4, N.D5], drum: 'kick', dur: 0.85, gap: 0.60 },
  { melody: N.G4, harmony: N.E4, bass: N.C3, chord: CHORD_C, drum: 'brush', dur: 0.45, gap: 0.34 },
  { melody: N.A4, harmony: N.E4, banjo: [N.C5, N.E5], drum: 'kick', dur: 0.50, gap: 0.36 },
  { melody: N.B4, harmony: N.G4, bass: N.G2, chord: CHORD_G, drum: 'brush', dur: 0.52, gap: 0.36 },
  { melody: N.A4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, banjo: [N.A4, N.D5, N.Fs5], drum: 'both', dur: 1.15, gap: 0.90, accent: true },

  // "...the radio reminds me of my home far away" (Em -> F -> C -> G -> D)
  { melody: N.E5, harmony: N.B4, bass: N.E3, chord: CHORD_EM, banjo: [N.B4, N.E5], drum: 'kick', dur: 0.54, gap: 0.36 },
  { melody: N.D5, harmony: N.A4, bass: N.D3, chord: CHORD_F, drum: 'brush', dur: 0.52, gap: 0.36 },
  { melody: N.C5, harmony: N.G4, bass: N.C3, chord: CHORD_C, banjo: [N.G4, N.C5, N.E5], drum: 'kick', dur: 0.82, gap: 0.58 },
  { melody: N.B4, harmony: N.G4, bass: N.G2, chord: CHORD_G, drum: 'brush', dur: 0.50, gap: 0.34 },
  { melody: N.A4, harmony: N.Fs4, bass: N.D3, chord: CHORD_D, banjo: [N.D5, N.Fs5], drum: 'both', dur: 1.15, gap: 0.95, accent: true },
];

class HeroMusicController {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private schedulerTimer: number | null = null;
  private noteIndex = 0;

  private musicUrl = '';
  private autoplayEnabled = true;
  private isMuted = false;
  private isPlaying = false;
  private needsInteraction = false;
  private listeners = new Set<Listener>();
  private unlockBound = false;
  private _gestureHandler: (() => void) | null = null;

  constructor() {
    try {
      const saved = window.localStorage.getItem(STORAGE_MUTED_KEY);
      if (saved === '1') {
        this.isMuted = true;
      }
    } catch {
      // Ignore storage access restrictions
    }
  }

  public getState(): HeroMusicState {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      needsInteraction: this.needsInteraction,
    };
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  private bindGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const handleGesture = () => {
      if (this.isMuted) {
        this.unbindGestureUnlock();
        return;
      }
      this.tryStartInternal(true);
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true, capture: true });
    window.addEventListener('keydown', handleGesture, { passive: true, capture: true });
    this._gestureHandler = handleGesture;
  }

  private unbindGestureUnlock() {
    if (!this.unlockBound || !this._gestureHandler || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this._gestureHandler, { capture: true });
    window.removeEventListener('keydown', this._gestureHandler, { capture: true });
    this.unlockBound = false;
    this._gestureHandler = null;
  }

  public configure(nextUrl: string, autoplay: boolean) {
    const cleaned = (nextUrl || '').trim();
    const urlChanged = cleaned !== this.musicUrl;
    this.musicUrl = cleaned;
    this.autoplayEnabled = autoplay;

    if (urlChanged) {
      this.stopPlaybackOnly();
    }

    if (!this.autoplayEnabled && !this.isPlaying) {
      this.isMuted = true;
      this.emit();
      return;
    }

    if (!this.isMuted && this.autoplayEnabled) {
      this.tryStartInternal(false);
    } else {
      this.emit();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }

    if (muted) {
      this.needsInteraction = false;
      this.stopPlaybackOnly();
      this.unbindGestureUnlock();
      this.emit();
    } else {
      this.tryStartInternal(true);
    }
  }

  public toggleMute() {
    this.setMuted(!this.isMuted);
  }

  public teardown() {
    this.stopPlaybackOnly();
    this.unbindGestureUnlock();
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  private stopPlaybackOnly() {
    this.isPlaying = false;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // Ignore pause errors
      }
    }
    if (this.schedulerTimer !== null) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.08);
      } catch {
        // Ignore
      }
    }
  }

  private async tryStartInternal(fromUserGesture: boolean) {
    if (this.isMuted) return;

    if (this.musicUrl) {
      if (!this.audioEl || this.audioEl.dataset.src !== this.musicUrl) {
        if (this.audioEl) {
          this.audioEl.pause();
        }
        const el = new Audio(this.musicUrl);
        el.loop = true;
        el.volume = 0.42;
        el.preload = 'auto';
        el.dataset.src = this.musicUrl;
        this.audioEl = el;
      }

      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.needsInteraction = false;
        this.unbindGestureUnlock();
        this.emit();
      } catch {
        this.isPlaying = false;
        if (!fromUserGesture) {
          this.needsInteraction = true;
          this.bindGestureUnlock();
        }
        this.emit();
      }
      return;
    }

    try {
      const AudioContextCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioContextCtor();
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }

      if (this.audioCtx.state !== 'running') {
        this.isPlaying = false;
        this.needsInteraction = true;
        this.bindGestureUnlock();
        this.emit();
        return;
      }

      this.needsInteraction = false;
      this.unbindGestureUnlock();

      if (!this.masterGain) {
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 0.27;
        this.masterGain.connect(this.audioCtx.destination);
      } else {
        this.masterGain.gain.setTargetAtTime(0.27, this.audioCtx.currentTime, 0.12);
      }

      if (!this.noiseBuffer) {
        const len = Math.floor(this.audioCtx.sampleRate * 0.12);
        const buf = this.audioCtx.createBuffer(1, len, this.audioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }

      if (!this.isPlaying) {
        this.isPlaying = true;
        this.scheduleNextStep();
      }
      this.emit();
    } catch {
      this.isPlaying = false;
      this.needsInteraction = true;
      this.bindGestureUnlock();
      this.emit();
    }
  }

  private scheduleNextStep() {
    if (!this.isPlaying || this.isMuted || !this.audioCtx || !this.masterGain) return;

    const step = FULL_COUNTRY_SONG[this.noteIndex];

    // 1. Upright Acoustic Bass
    if (step.bass) {
      this.playUprightBass(step.bass, Math.min(step.dur + 0.25, 0.85));
    }

    // 2. Strummed Acoustic Rhythm Guitar Chords
    if (step.chord && step.chord.length > 0) {
      step.chord.forEach((f, idx) => {
        this.pluckGuitarString(f, step.dur + 0.18, 0.085, 0.016 * idx);
      });
    }

    // 3. Lead Country Fiddle / Violin + Harmony
    if (step.melody) {
      this.playCountryFiddle(step.melody, step.dur, step.accent ? 0.22 : 0.17, 0.01);
      // Guitar lead double-pluck for warm acoustic blend
      this.pluckGuitarString(step.melody, step.dur, step.accent ? 0.22 : 0.16, 0.006);
    }
    if (step.harmony) {
      this.playCountryFiddle(step.harmony, step.dur * 0.9, 0.075, 0.025);
    }

    // 4. Country Banjo Arpeggio Fills
    if (step.banjo && step.banjo.length > 0) {
      step.banjo.forEach((f, idx) => {
        this.pluckBanjo(f, 0.26, 0.085, 0.09 * idx + 0.05);
      });
    }

    // 5. Soft Country Brush Kick & Snare Percussion
    if (step.drum === 'kick' || step.drum === 'both') {
      this.playSoftKick(0);
    }
    if (step.drum === 'brush' || step.drum === 'both') {
      this.playBrushSnare(step.drum === 'both' ? 0.18 : 0.02);
    }

    this.noteIndex = (this.noteIndex + 1) % FULL_COUNTRY_SONG.length;
    this.schedulerTimer = window.setTimeout(() => {
      this.scheduleNextStep();
    }, Math.round(step.gap * 1000));
  }

  private pluckGuitarString(freq: number, dur: number, peak: number, delaySec: number) {
    if (!this.audioCtx || !this.masterGain) return;
    const startAt = this.audioCtx.currentTime + delaySec;

    const oscBody = this.audioCtx.createOscillator();
    const oscHarm = this.audioCtx.createOscillator();
    const harmGain = this.audioCtx.createGain();
    const bodyFilter = this.audioCtx.createBiquadFilter();
    const amp = this.audioCtx.createGain();

    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq, startAt);

    oscHarm.type = 'sawtooth';
    oscHarm.frequency.setValueAtTime(freq * 2, startAt);
    harmGain.gain.value = 0.2;

    bodyFilter.type = 'lowpass';
    bodyFilter.Q.value = 1.4;
    bodyFilter.frequency.setValueAtTime(3200, startAt);
    bodyFilter.frequency.exponentialRampToValueAtTime(760, startAt + Math.min(0.4, dur));

    amp.gain.setValueAtTime(0.0001, startAt);
    amp.gain.linearRampToValueAtTime(peak, startAt + 0.008);
    amp.gain.exponentialRampToValueAtTime(peak * 0.36, startAt + 0.22);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + dur + 0.16);

    oscBody.connect(bodyFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(bodyFilter);
    bodyFilter.connect(amp);
    amp.connect(this.masterGain);

    oscBody.start(startAt);
    oscHarm.start(startAt);
    oscBody.stop(startAt + dur + 0.2);
    oscHarm.stop(startAt + dur + 0.2);
  }

  private playCountryFiddle(freq: number, dur: number, peak: number, delaySec: number) {
    if (!this.audioCtx || !this.masterGain) return;
    const startAt = this.audioCtx.currentTime + delaySec;

    const osc = this.audioCtx.createOscillator();
    const vibrato = this.audioCtx.createOscillator();
    const vibGain = this.audioCtx.createGain();
    const filter = this.audioCtx.createBiquadFilter();
    const env = this.audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startAt);

    vibrato.type = 'sine';
    vibrato.frequency.value = 5.5;
    vibGain.gain.value = freq * 0.006; // warm expressive violin vibrato
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 2.4), startAt);
    filter.Q.value = 0.9;

    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(peak, startAt + 0.08);
    env.gain.setValueAtTime(peak * 0.85, startAt + Math.max(0.09, dur - 0.12));
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + dur + 0.1);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(startAt);
    vibrato.start(startAt);
    osc.stop(startAt + dur + 0.14);
    vibrato.stop(startAt + dur + 0.14);
  }

  private pluckBanjo(freq: number, dur: number, peak: number, delaySec: number) {
    if (!this.audioCtx || !this.masterGain) return;
    const startAt = this.audioCtx.currentTime + delaySec;

    const osc = this.audioCtx.createOscillator();
    const filter = this.audioCtx.createBiquadFilter();
    const amp = this.audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startAt);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1950, startAt);
    filter.Q.value = 2.2;

    amp.gain.setValueAtTime(0.0001, startAt);
    amp.gain.linearRampToValueAtTime(peak, startAt + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);

    osc.start(startAt);
    osc.stop(startAt + dur + 0.04);
  }

  private playUprightBass(freq: number, dur: number) {
    if (!this.audioCtx || !this.masterGain) return;
    const startAt = this.audioCtx.currentTime;

    const osc = this.audioCtx.createOscillator();
    const filter = this.audioCtx.createBiquadFilter();
    const amp = this.audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startAt);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startAt);

    amp.gain.setValueAtTime(0.0001, startAt);
    amp.gain.linearRampToValueAtTime(0.32, startAt + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);

    osc.start(startAt);
    osc.stop(startAt + dur + 0.04);
  }

  private playSoftKick(delaySec: number) {
    if (!this.audioCtx || !this.masterGain) return;
    const startAt = this.audioCtx.currentTime + delaySec;

    const osc = this.audioCtx.createOscillator();
    const amp = this.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, startAt);
    osc.frequency.exponentialRampToValueAtTime(46, startAt + 0.09);

    amp.gain.setValueAtTime(0.18, startAt);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.14);

    osc.connect(amp);
    amp.connect(this.masterGain);

    osc.start(startAt);
    osc.stop(startAt + 0.16);
  }

  private playBrushSnare(delaySec: number) {
    if (!this.audioCtx || !this.masterGain || !this.noiseBuffer) return;
    const startAt = this.audioCtx.currentTime + delaySec;

    const src = this.audioCtx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3200;

    const amp = this.audioCtx.createGain();
    amp.gain.setValueAtTime(0.045, startAt);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.085);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain);

    src.start(startAt);
    src.stop(startAt + 0.1);
  }
}

export const heroMusicPlayer = new HeroMusicController();
