"use client";

// Web Audio API engine providing high-fidelity procedural audiophile audio and real-time acoustic DSP filtering.
// Engineered with strict Safari (macOS & iOS WebKit) and Chrome/Firefox/Edge compatibility.
class SoundLabEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private currentTrack = "jazz";
  private isTubeAmp = false;
  private speakerProfile: "bookshelf" | "tower" = "tower";
  private isSubwooferActive = true;

  // Audio Graph Nodes
  private masterGain: GainNode | null = null;
  private busGain: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private midFilter: BiquadFilterNode | null = null;
  private trebleFilter: BiquadFilterNode | null = null;
  private subFilter: BiquadFilterNode | null = null;
  private subGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private vinylCrackleGain: GainNode | null = null;
  private crackleSource: AudioBufferSourceNode | null = null;
  private loopInterval: any = null;

  // Initialize Web Audio Context and DSP Chain
  public initContext() {
    if (typeof window === "undefined") return;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Output with generous audible headroom
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      // Bus Gain collecting all instrument sources
      this.busGain = this.ctx.createGain();
      this.busGain.gain.value = 1.0;

      // Analyser Node for VU Meters & Canvas FFT Spectrum
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.75;

      // Speaker EQ Tone Stack (Standard Biquad filters, 100% stable across all browsers)
      this.bassFilter = this.ctx.createBiquadFilter();
      this.bassFilter.type = "lowshelf";
      this.bassFilter.frequency.value = 120;
      this.bassFilter.gain.value = 0;

      this.midFilter = this.ctx.createBiquadFilter();
      this.midFilter.type = "peaking";
      this.midFilter.frequency.value = 1600;
      this.midFilter.Q.value = 1.0;
      this.midFilter.gain.value = 0;

      this.trebleFilter = this.ctx.createBiquadFilter();
      this.trebleFilter.type = "highshelf";
      this.trebleFilter.frequency.value = 7500;
      this.trebleFilter.gain.value = 0;

      // Subwoofer Branch (20Hz - 85Hz Low-Pass)
      this.subFilter = this.ctx.createBiquadFilter();
      this.subFilter.type = "lowpass";
      this.subFilter.frequency.value = 85;
      this.subFilter.Q.value = 1.0;

      this.subGain = this.ctx.createGain();
      this.subGain.gain.value = 1.0;

      // Connect DSP Chain:
      // busGain -> bassFilter -> midFilter -> trebleFilter -> analyser -> masterGain -> destination
      // busGain -> subFilter -> subGain -> analyser
      this.busGain.connect(this.bassFilter);
      this.bassFilter.connect(this.midFilter);
      this.midFilter.connect(this.trebleFilter);
      this.trebleFilter.connect(this.analyser);

      this.busGain.connect(this.subFilter);
      this.subFilter.connect(this.subGain);
      this.subGain.connect(this.analyser);

      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Setup vinyl crackle buffer
      this.initVinylCrackle();
    }

    // Direct synchronous resume for Safari gesture stack
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  // Universal Safari Audio Unlocker (called synchronously in onClick)
  public unlockAudio() {
    this.initContext();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    // Play a microscopic silent audio buffer directly to unfreeze WebKit audio hardware
    try {
      if (this.ctx) {
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
      }
    } catch {}
  }

  // Realistic vinyl surface crackle generator
  private initVinylCrackle() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.055;
        b1 = 0.99332 * b1 + white * 0.075;
        b2 = 0.96900 * b2 + white * 0.15;
        let val = b0 + b1 + b2 + white * 0.5;
        // Periodic random vinyl dust pop
        if (Math.random() < 0.0004) {
          val += (Math.random() > 0.5 ? 1 : -1) * 3.0;
        }
        data[i] = val * 0.02;
      }

      this.crackleSource = this.ctx.createBufferSource();
      this.crackleSource.buffer = buffer;
      this.crackleSource.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 1400;
      noiseFilter.Q.value = 0.8;

      this.vinylCrackleGain = this.ctx.createGain();
      this.vinylCrackleGain.gain.value = 0;

      this.crackleSource.connect(noiseFilter);
      noiseFilter.connect(this.vinylCrackleGain);
      this.vinylCrackleGain.connect(this.masterGain);

      this.crackleSource.start(0);
    } catch {
      // Fallback gracefully if buffer source is constrained
    }
  }

  // Play realistic acoustic chord progressions matching genre
  public start(track: string = "jazz") {
    this.unlockAudio();
    if (!this.ctx || !this.busGain) return;

    this.stop();
    this.isPlaying = true;
    this.currentTrack = track;

    // Atmospheric crackle on vinyl track
    if (track === "vinyl") {
      this.setVinylCrackle(0.35);
    } else {
      this.setVinylCrackle(0);
    }

    this.applyAcousticSettings();

    // Distinct musical chord progressions and tempos per genre
    const tempo = track === "classical" ? 72 : track === "vinyl" ? 92 : track === "bass" ? 64 : 88;
    const beatMs = (60 / tempo) * 1000;

    let step = 0;
    const playStep = () => {
      if (!this.isPlaying || !this.ctx || !this.busGain) return;

      try {
        // Safe 30ms lookahead time ensures Safari never encounters past timestamps
        const now = this.ctx.currentTime + 0.03;
        const dur = (beatMs / 1000) * 1.6;

        // Distinct root notes per genre:
        // Jazz: Cmaj9 -> Am7 -> Dm9 -> G13 (Warm acoustic swing)
        // Classical: C -> Em -> Am -> F (Symphonic Debussy impressionism)
        // Vinyl: Dreams style Fmaj7 -> G6 progression
        // Bass: Deep 35Hz - 55Hz subterranean cinematic pedal tones
        const rootNotes =
          track === "jazz"
            ? [130.81, 146.83, 164.81, 174.61, 196.0, 220.0]
            : track === "classical"
            ? [130.81, 164.81, 196.0, 220.0, 261.63]
            : track === "bass"
            ? [43.65, 55.0, 65.41, 73.42] // F1, A1, C2, D2
            : [110.0, 130.81, 146.83, 164.81]; // A2, C3, D3, E3

        const baseFreq = rootNotes[step % rootNotes.length];

        // 1. Primary Instrument Oscillator (Warm body)
        const osc1 = this.ctx.createOscillator();
        const osc1Gain = this.ctx.createGain();

        // Waveform selection
        osc1.type =
          track === "jazz"
            ? "triangle"
            : track === "classical"
            ? "sine"
            : track === "vinyl"
            ? "triangle"
            : "sine";

        osc1.frequency.setValueAtTime(baseFreq * 2, now);

        // Linear ramps: 100% compatible with Safari WebKit
        osc1Gain.gain.setValueAtTime(0, now);
        osc1Gain.gain.linearRampToValueAtTime(this.isTubeAmp ? 0.38 : 0.32, now + 0.06);
        osc1Gain.gain.linearRampToValueAtTime(0.01, now + dur);
        osc1Gain.gain.setValueAtTime(0, now + dur + 0.02);

        osc1.connect(osc1Gain);
        osc1Gain.connect(this.busGain);
        osc1.start(now);
        osc1.stop(now + dur + 0.05);

        // 2. Harmonic Upper Extension (Air, Strings, Transients)
        const osc2 = this.ctx.createOscillator();
        const osc2Gain = this.ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(
          track === "classical" ? baseFreq * 2.5 : baseFreq * 3,
          now
        );

        osc2Gain.gain.setValueAtTime(0, now);
        osc2Gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
        osc2Gain.gain.linearRampToValueAtTime(0.01, now + dur * 0.9);
        osc2Gain.gain.setValueAtTime(0, now + dur);

        osc2.connect(osc2Gain);
        osc2Gain.connect(this.busGain);
        osc2.start(now);
        osc2.stop(now + dur + 0.05);

        // 3. Sub-Bass Fundamental (Acoustic Upright / Subwoofer Driver)
        const subOsc = this.ctx.createOscillator();
        const subOscGain = this.ctx.createGain();
        subOsc.type = "sine";
        subOsc.frequency.setValueAtTime(
          track === "bass" ? baseFreq : baseFreq * 0.5,
          now
        );

        const subAmp = track === "bass" ? 0.65 : 0.45;
        subOscGain.gain.setValueAtTime(0, now);
        subOscGain.gain.linearRampToValueAtTime(subAmp, now + 0.05);
        subOscGain.gain.linearRampToValueAtTime(0.01, now + dur * 0.85);
        subOscGain.gain.setValueAtTime(0, now + dur);

        subOsc.connect(subOscGain);
        subOscGain.connect(this.busGain);
        subOsc.start(now);
        subOsc.stop(now + dur + 0.05);

        step++;
      } catch (err) {
        console.warn("SoundLab audio step notice:", err);
      }
    };

    // Trigger first note immediately so there is zero delay on click
    playStep();
    this.loopInterval = setInterval(playStep, beatMs);
  }

  public stop() {
    this.isPlaying = false;
    this.setVinylCrackle(0);
    if (this.loopInterval) {
      clearInterval(this.loopInterval);
      this.loopInterval = null;
    }
  }

  // Audio configuration toggles
  public setTubeAmp(enabled: boolean) {
    this.isTubeAmp = enabled;
    if (!this.ctx) return;
    const now = this.ctx.currentTime + 0.02;

    // Tube warmth: boosts musical 2nd-order harmonics and sweet lower mids
    if (this.midFilter) {
      this.midFilter.gain.setTargetAtTime(enabled ? 3.0 : 0.5, now, 0.1);
    }
    if (this.bassFilter) {
      this.bassFilter.gain.setTargetAtTime(enabled ? 2.5 : 0.5, now, 0.1);
    }
  }

  public setSpeakerProfile(profile: "bookshelf" | "tower") {
    this.speakerProfile = profile;
    this.applyAcousticSettings();
  }

  public setSubwooferActive(active: boolean) {
    this.isSubwooferActive = active;
    if (this.subGain && this.ctx) {
      this.subGain.gain.setTargetAtTime(
        active ? 1.0 : 0.0001,
        this.ctx.currentTime + 0.02,
        0.08
      );
    }
  }

  public setVinylCrackle(level: number) {
    if (this.vinylCrackleGain && this.ctx) {
      this.vinylCrackleGain.gain.setTargetAtTime(level, this.ctx.currentTime + 0.02, 0.05);
    }
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.ctx.currentTime + 0.02,
        0.05
      );
    }
  }

  // Trigger authentic mechanical needle drop sound
  public playNeedleDrop(onComplete?: () => void) {
    this.unlockAudio();
    if (!this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime + 0.03;

      // 1. Mechanical tonearm click
      const click = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(320, now);
      clickGain.gain.setValueAtTime(0, now);
      clickGain.gain.linearRampToValueAtTime(0.35, now + 0.01);
      clickGain.gain.linearRampToValueAtTime(0.01, now + 0.05);
      clickGain.gain.setValueAtTime(0, now + 0.06);

      click.connect(clickGain);
      clickGain.connect(this.masterGain);
      click.start(now);
      click.stop(now + 0.07);

      // 2. Heavy needle landing thud
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = "sine";
      thud.frequency.setValueAtTime(95, now + 0.08);
      thudGain.gain.setValueAtTime(0, now + 0.08);
      thudGain.gain.linearRampToValueAtTime(0.75, now + 0.12);
      thudGain.gain.linearRampToValueAtTime(0.01, now + 0.35);
      thudGain.gain.setValueAtTime(0, now + 0.38);

      thud.connect(thudGain);
      thudGain.connect(this.masterGain);
      thud.start(now + 0.08);
      thud.stop(now + 0.4);

      // 3. Kick in vinyl crackle
      this.setVinylCrackle(0.45);
    } catch {}

    if (onComplete) {
      setTimeout(onComplete, 400);
    }
  }

  private applyAcousticSettings() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + 0.02;

    if (this.speakerProfile === "tower") {
      // Tower speakers: wide soundstage, deep low-end, rich lower mid
      this.bassFilter?.gain.setTargetAtTime(3.5, now, 0.1);
      this.midFilter?.gain.setTargetAtTime(1.0, now, 0.1);
      this.trebleFilter?.gain.setTargetAtTime(2.0, now, 0.1);
    } else {
      // Bookshelf: sharp imaging, fast transient response, focused mid
      this.bassFilter?.gain.setTargetAtTime(-1.5, now, 0.1);
      this.midFilter?.gain.setTargetAtTime(2.5, now, 0.1);
      this.trebleFilter?.gain.setTargetAtTime(3.0, now, 0.1);
    }
  }

  // Get live spectrum frequencies and VU meter levels
  public getAcousticMetrics(): {
    frequencyData: Uint8Array;
    leftVU: number;
    rightVU: number;
  } {
    if (!this.analyser) {
      return {
        frequencyData: new Uint8Array(0),
        leftVU: -20,
        rightVU: -20,
      };
    }

    const bufferLength = this.analyser.frequencyBinCount;
    const frequencyData = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(frequencyData);

    // Compute RMS amplitude
    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      sum += (frequencyData[i] / 255) * (frequencyData[i] / 255);
    }
    const rms = Math.sqrt(sum / bufferLength);

    // Convert to dB scale (-20dB to +3dB)
    const db = rms > 0.001 ? 20 * Math.log10(rms) : -20;
    const clampedDb = Math.max(-20, Math.min(3, db + 6));

    // Slight stereo variation for realism
    const leftVU = clampedDb;
    const rightVU = Math.max(-20, Math.min(3, clampedDb + (Math.random() * 0.8 - 0.4)));

    return { frequencyData, leftVU, rightVU };
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const soundLab = new SoundLabEngine();
