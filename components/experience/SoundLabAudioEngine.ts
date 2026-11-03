"use client";

// Web Audio API engine providing high-fidelity procedural audiophile audio and real-time acoustic DSP filtering
class SoundLabEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private currentTrack = "jazz";
  private isTubeAmp = false;
  private speakerProfile: "bookshelf" | "tower" = "tower";
  private isSubwooferActive = true;
  private masterGain: GainNode | null = null;
  private tubeShaper: WaveShaperNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private midFilter: BiquadFilterNode | null = null;
  private trebleFilter: BiquadFilterNode | null = null;
  private subFilter: BiquadFilterNode | null = null;
  private subGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private vinylCrackleGain: GainNode | null = null;
  private loopInterval: any = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master output
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.75;

      // Real-time Analyser for VU Meters and Canvas Spectrum Visualizer
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      // Tube Harmonics WaveShaper
      this.tubeShaper = this.ctx.createWaveShaper();
      this.tubeShaper.curve = this.makeDistortionCurve(0) as any;
      this.tubeShaper.oversample = "4x";

      // Speaker EQ Tone Stack
      this.bassFilter = this.ctx.createBiquadFilter();
      this.bassFilter.type = "lowshelf";
      this.bassFilter.frequency.value = 120;
      this.bassFilter.gain.value = 0;

      this.midFilter = this.ctx.createBiquadFilter();
      this.midFilter.type = "peaking";
      this.midFilter.frequency.value = 1800;
      this.midFilter.Q.value = 1.0;
      this.midFilter.gain.value = 0;

      this.trebleFilter = this.ctx.createBiquadFilter();
      this.trebleFilter.type = "highshelf";
      this.trebleFilter.frequency.value = 7500;
      this.trebleFilter.gain.value = 0;

      // Subwoofer Branch (20Hz - 80Hz Lowpass)
      this.subFilter = this.ctx.createBiquadFilter();
      this.subFilter.type = "lowpass";
      this.subFilter.frequency.value = 85;
      this.subFilter.Q.value = 1.2;

      this.subGain = this.ctx.createGain();
      this.subGain.gain.value = 1.0;

      // Connect DSP chain
      // Source -> TubeShaper -> Bass -> Mid -> Treble -> Analyser -> Master -> Destination
      //          \-> SubFilter -> SubGain -> Analyser
      this.tubeShaper.connect(this.bassFilter);
      this.bassFilter.connect(this.midFilter);
      this.midFilter.connect(this.trebleFilter);
      this.trebleFilter.connect(this.analyser);

      this.tubeShaper.connect(this.subFilter);
      this.subFilter.connect(this.subGain);
      this.subGain.connect(this.analyser);

      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Dedicated vinyl surface crackle path
      this.initVinylCrackle();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // Soft tube saturation curve for analog warmth
  private makeDistortionCurve(amount: number): Float32Array {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      if (k === 0) {
        curve[i] = x;
      } else {
        curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
      }
    }
    return curve;
  }

  // Realistic vinyl surface noise generator
  private initVinylCrackle() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Subtle pink noise + tiny micro crackle spikes
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.153852;
      let val = b0 + b1 + b2 + white * 0.5362;
      // Random vinyl dust pop
      if (Math.random() < 0.0003) {
        val += (Math.random() > 0.5 ? 1 : -1) * 3.5;
      }
      data[i] = val * 0.015;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 1200;
    noiseFilter.Q.value = 0.7;

    this.vinylCrackleGain = this.ctx.createGain();
    this.vinylCrackleGain.gain.value = 0;

    noise.connect(noiseFilter);
    noiseFilter.connect(this.vinylCrackleGain);
    this.vinylCrackleGain.connect(this.masterGain);
    noise.start();
  }

  // Play realistic acoustic chord progressions matching genre
  public start(track: string = "jazz") {
    this.initContext();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (!this.ctx || !this.tubeShaper) return;

    this.stop();
    this.isPlaying = true;
    this.currentTrack = track;

    // Track-specific atmospheric texture
    if (track === "vinyl") {
      this.setVinylCrackle(0.35);
    } else {
      this.setVinylCrackle(0);
    }

    this.applyAcousticSettings();

    // Procedural Audiophile Instrument Harmonics
    // Generates lush chords, acoustic bass, warm vibraphone, and dynamic peaks
    const tempo = track === "classical" ? 76 : track === "vinyl" ? 92 : track === "bass" ? 64 : 88;
    const beatMs = (60 / tempo) * 1000;

    let step = 0;
    const playStep = () => {
      if (!this.isPlaying || !this.ctx || !this.tubeShaper) return;

      const now = this.ctx.currentTime;
      const rootNotes =
        track === "jazz"
          ? [130.81, 146.83, 164.81, 174.61, 196.0, 220.0] // C, D, E, F, G, A
          : track === "classical"
          ? [130.81, 164.81, 196.0, 246.94, 261.63] // C, E, G, B, C
          : track === "bass"
          ? [55.0, 65.41, 73.42, 82.41] // Deep sub A1, C2, D2, E2
          : [110.0, 130.81, 146.83, 164.81]; // A2, C3, D3, E3

      const baseFreq = rootNotes[step % rootNotes.length];

      // 1. Warm Acoustic Instrument Oscillator
      const osc1 = this.ctx.createOscillator();
      const osc1Gain = this.ctx.createGain();
      osc1.type = track === "vinyl" || track === "jazz" ? "triangle" : "sine";
      osc1.frequency.setValueAtTime(baseFreq * 2, now);

      // Envelope
      osc1Gain.gain.setValueAtTime(0.001, now);
      osc1Gain.gain.exponentialRampToValueAtTime(0.35, now + 0.08);
      osc1Gain.gain.exponentialRampToValueAtTime(0.001, now + (beatMs / 1000) * 1.8);

      osc1.connect(osc1Gain);
      osc1Gain.connect(this.tubeShaper);
      osc1.start(now);
      osc1.stop(now + (beatMs / 1000) * 2);

      // 2. Harmonic Upper Extension (Crystal Highs & Air)
      const osc2 = this.ctx.createOscillator();
      const osc2Gain = this.ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(baseFreq * 3, now);

      osc2Gain.gain.setValueAtTime(0.001, now);
      osc2Gain.gain.exponentialRampToValueAtTime(0.15, now + 0.12);
      osc2Gain.gain.exponentialRampToValueAtTime(0.001, now + (beatMs / 1000) * 1.5);

      osc2.connect(osc2Gain);
      osc2Gain.connect(this.tubeShaper);
      osc2.start(now);
      osc2.stop(now + (beatMs / 1000) * 1.6);

      // 3. Sub-Bass Wave (Acoustic Upright / Bass Drum)
      const subOsc = this.ctx.createOscillator();
      const subOscGain = this.ctx.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(baseFreq * 0.5, now);

      subOscGain.gain.setValueAtTime(0.001, now);
      subOscGain.gain.exponentialRampToValueAtTime(track === "bass" ? 0.6 : 0.4, now + 0.05);
      subOscGain.gain.exponentialRampToValueAtTime(0.001, now + (beatMs / 1000) * 1.2);

      subOsc.connect(subOscGain);
      subOscGain.connect(this.tubeShaper);
      subOsc.start(now);
      subOsc.stop(now + (beatMs / 1000) * 1.3);

      step++;
    };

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
    if (this.tubeShaper) {
      this.tubeShaper.curve = this.makeDistortionCurve(enabled ? 8.5 : 0) as any;
    }
  }

  public setSpeakerProfile(profile: "bookshelf" | "tower") {
    this.speakerProfile = profile;
    this.applyAcousticSettings();
  }

  public setSubwooferActive(active: boolean) {
    this.isSubwooferActive = active;
    if (this.subGain && this.ctx) {
      this.subGain.gain.setTargetAtTime(active ? 1.0 : 0.001, this.ctx.currentTime, 0.08);
    }
  }

  public setVinylCrackle(level: number) {
    if (this.vinylCrackleGain && this.ctx) {
      this.vinylCrackleGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05);
    }
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.ctx.currentTime,
        0.05
      );
    }
  }

  // Trigger authentic mechanical needle drop sound
  public playNeedleDrop(onComplete?: () => void) {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // 1. Mechanical tonearm motor click
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(320, now);
    clickGain.gain.setValueAtTime(0.3, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    click.connect(clickGain);
    clickGain.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.05);

    // 2. Heavy needle landing thud
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(95, now + 0.08);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.25);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.setValueAtTime(0.75, now + 0.08);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now + 0.08);
    thud.stop(now + 0.4);

    // 3. Kick in vinyl crackle
    this.setVinylCrackle(0.45);

    if (onComplete) {
      setTimeout(onComplete, 400);
    }
  }

  private applyAcousticSettings() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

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
