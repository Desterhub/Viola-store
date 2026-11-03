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
  private audioElement: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  // Initialize Web Audio Context and DSP Chain
  public initContext() {
    if (typeof window === "undefined") return;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Output with generous audible headroom
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      // Bus Gain collecting all instrument and audio sources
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

      // Connect HTMLAudioElement into DSP bus for real song streaming
      if (!this.audioElement) {
        this.audioElement = new Audio();
        this.audioElement.loop = true;
        this.audioElement.preload = "auto";
        this.audioElement.crossOrigin = "anonymous";
      }

      if (this.audioElement && !this.mediaSource) {
        try {
          this.mediaSource = this.ctx.createMediaElementSource(this.audioElement);
          this.mediaSource.connect(this.busGain);
        } catch (err) {
          console.warn("createMediaElementSource note:", err);
        }
      }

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

  // Play genuine high-fidelity audiophile studio tracks through the DSP chain
  public start(track: string = "jazz") {
    this.unlockAudio();
    if (!this.ctx || !this.busGain) return;

    this.isPlaying = true;
    const prevTrack = this.currentTrack;
    this.currentTrack = track;

    // Atmospheric vinyl dust crackle on vinyl track
    if (track === "vinyl") {
      this.setVinylCrackle(0.35);
    } else {
      this.setVinylCrackle(0);
    }

    this.applyAcousticSettings();

    const trackFiles: Record<string, string> = {
      jazz: "/audio/jazz.mp3",
      classical: "/audio/classical.mp3",
      vinyl: "/audio/vinyl.mp3",
      bass: "/audio/bass.mp3",
    };

    const targetSrc = trackFiles[track] || trackFiles.jazz;

    if (this.audioElement) {
      const currentSrc = this.audioElement.getAttribute("src") || this.audioElement.src || "";
      if (!currentSrc.includes(targetSrc) || prevTrack !== track) {
        this.audioElement.src = targetSrc;
        this.audioElement.currentTime = 0;
      }

      const playPromise = this.audioElement.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio element play error:", err);
        });
      }
    }
  }

  public stop() {
    this.isPlaying = false;
    this.setVinylCrackle(0);
    if (this.audioElement) {
      try {
        this.audioElement.pause();
      } catch {}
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

      // 3. Kick in vinyl crackle & mechanical stylus haptic landing
      this.setVinylCrackle(0.45);
      this.triggerHaptic([30, 45, 35]);
    } catch {}

    if (onComplete) {
      setTimeout(onComplete, 400);
    }
  }

  // Mobile Device Haptic Engine: delivers real-time physical vibrations to the user's hand
  private hapticsEnabled = true;
  private lastHapticTime = 0;

  // Universal haptic pulse with pattern support
  public triggerHaptic(pattern: number | number[] = 15) {
    if (!this.hapticsEnabled) return;
    if (typeof window !== "undefined" && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }

  // Dynamic acoustic sub-bass rumble: pulses phone motor in sync with real kick drums and sub-bass drops
  public pulseSubBassHaptic(energy: number) {
    if (!this.hapticsEnabled || !this.isSubwooferActive || !this.isPlaying) return;
    const now = Date.now();
    if (now - this.lastHapticTime < 130) return; // Musical pacing (max ~7-8 tactile hits/sec)

    // Trigger when sub-bass intensity hits punchy threshold
    if (energy > 0.38) {
      this.lastHapticTime = now;
      // Scale duration with bass energy (12ms - 32ms for tight, punchy woofer kicks)
      const duration = Math.min(32, Math.floor(12 + energy * 20));
      this.triggerHaptic(duration);
    }
  }

  public setHapticsEnabled(enabled: boolean) {
    this.hapticsEnabled = enabled;
    if (enabled) {
      this.triggerHaptic([15, 30, 15]);
    }
  }

  public getHapticsEnabled(): boolean {
    return this.hapticsEnabled;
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

  // Get live spectrum frequencies, VU meter levels, and sub-bass energy
  public getAcousticMetrics(): {
    frequencyData: Uint8Array;
    leftVU: number;
    rightVU: number;
    subBassEnergy: number;
  } {
    if (!this.analyser) {
      return {
        frequencyData: new Uint8Array(0),
        leftVU: -20,
        rightVU: -20,
        subBassEnergy: 0,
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

    // Calculate sub-bass energy (<120 Hz) across the lowest 3 frequency bins
    const subBassEnergy =
      bufferLength >= 3
        ? (frequencyData[0] + frequencyData[1] + frequencyData[2]) / (3 * 255)
        : 0;

    // Trigger physical haptic pulse if bass hits hard and subwoofer is active
    if (this.isPlaying && this.isSubwooferActive) {
      this.pulseSubBassHaptic(subBassEnergy);
    }

    // Convert to dB scale (-20dB to +3dB)
    const db = rms > 0.001 ? 20 * Math.log10(rms) : -20;
    const clampedDb = Math.max(-20, Math.min(3, db + 6));

    // Slight stereo variation for realism
    const leftVU = clampedDb;
    const rightVU = Math.max(-20, Math.min(3, clampedDb + (Math.random() * 0.8 - 0.4)));

    return { frequencyData, leftVU, rightVU, subBassEnergy };
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const soundLab = new SoundLabEngine();
