"use client";

import type { SeasonThemeId, SfxKind } from "@/lib/types";

type WindowWithAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

type ProgressionSpec = {
  bpm: number;
  label: string;
  bellShimmer: boolean;
  chords: number[][];
  bass: number[];
  melody: number[];
};

const SEASON_PROGRESSIONS: Record<SeasonThemeId, ProgressionSpec> = {
  christmas: {
    bpm: 72,
    label: "Holiday Café Music-Box Lo-Fi",
    bellShimmer: true,
    chords: [
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [392.0, 466.16, 587.33, 698.46], // Gm7
      [261.63, 329.63, 466.16, 587.33], // C9
    ],
    bass: [174.61, 146.83, 196.0, 130.81],
    melody: [659.25, 698.46, 880.0, 783.99, 1046.5, 880.0, 698.46, 587.33],
  },
  winter: {
    bpm: 72,
    label: "Fireside Cocoa Rhodes",
    bellShimmer: true,
    chords: [
      [349.23, 440.0, 523.25, 659.25],
      [293.66, 349.23, 440.0, 523.25],
      [392.0, 466.16, 587.33, 698.46],
      [261.63, 329.63, 466.16, 587.33],
    ],
    bass: [174.61, 146.83, 196.0, 130.81],
    melody: [523.25, 659.25, 698.46, 880.0, 783.99, 659.25, 587.33, 523.25],
  },
  autumn: {
    bpm: 76,
    label: "Autumn Spice Jazz Café",
    bellShimmer: false,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [293.66, 349.23, 440.0, 659.25], // Dm9
      [196.0, 329.63, 349.23, 440.0], // G13
    ],
    bass: [130.81, 110.0, 146.83, 98.0],
    melody: [523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 493.88],
  },
  thanksgiving: {
    bpm: 76,
    label: "Harvest Roast Acoustic Lo-Fi",
    bellShimmer: false,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0, 659.25],
      [196.0, 329.63, 349.23, 440.0],
    ],
    bass: [130.81, 110.0, 146.83, 98.0],
    melody: [493.88, 523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440.0],
  },
  spring: {
    bpm: 80,
    label: "Sakura Matcha Electric Piano",
    bellShimmer: true,
    chords: [
      [392.0, 493.88, 587.33, 739.99], // Gmaj7
      [329.63, 392.0, 493.88, 587.33], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [293.66, 369.99, 523.25, 659.25], // D9
    ],
    bass: [196.0, 164.81, 130.81, 146.83],
    melody: [587.33, 739.99, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33],
  },
  valentines: {
    bpm: 78,
    label: "Rose Latte Slow Jam",
    bellShimmer: true,
    chords: [
      [392.0, 493.88, 587.33, 739.99],
      [329.63, 392.0, 493.88, 587.33],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 523.25, 659.25],
    ],
    bass: [196.0, 164.81, 130.81, 146.83],
    melody: [739.99, 783.99, 880.0, 987.77, 783.99, 659.25, 587.33, 493.88],
  },
  summer: {
    bpm: 84,
    label: "Iced Brew Bossa Lounge",
    bellShimmer: false,
    chords: [
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [329.63, 392.0, 493.88, 587.33], // Em7
      [220.0, 277.18, 392.0, 493.88], // A9
    ],
    bass: [146.83, 123.47, 164.81, 110.0],
    melody: [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 440.0],
  },
  "new-year": {
    bpm: 84,
    label: "Golden Toast Lounge",
    bellShimmer: true,
    chords: [
      [293.66, 369.99, 440.0, 554.37],
      [246.94, 293.66, 369.99, 440.0],
      [329.63, 392.0, 493.88, 587.33],
      [220.0, 277.18, 392.0, 493.88],
    ],
    bass: [146.83, 123.47, 164.81, 110.0],
    melody: [554.37, 587.33, 739.99, 880.0, 987.77, 880.0, 739.99, 587.33],
  },
  halloween: {
    bpm: 74,
    label: "Midnight Pumpkin Waltz",
    bellShimmer: true,
    chords: [
      [220.0, 261.63, 329.63, 493.88], // Am9
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [293.66, 349.23, 440.0, 659.25], // Dm9
      [164.81, 207.65, 246.94, 293.66], // E7
    ],
    bass: [110.0, 87.31, 146.83, 82.41],
    melody: [440.0, 493.88, 523.25, 659.25, 587.33, 523.25, 493.88, 415.3],
  },
};

export function getSeasonTrackLabel(season: SeasonThemeId): string {
  return SEASON_PROGRESSIONS[season].label;
}

class CafeAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxFilter: BiquadFilterNode | null = null;
  private hushSource: AudioBufferSourceNode | null = null;
  private hushGain: GainNode | null = null;

  private playing = false;
  private season: SeasonThemeId = "christmas";
  private musicVol = 0.35;
  private sfxVol = 0.55;
  private stepTimer: number | null = null;
  private stepCount = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ?? (window as WindowWithAudio).webkitAudioContext;
      if (!AudioCtor) return null;

      const ctx = new AudioCtor();

      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = "lowpass";
      musicFilter.frequency.value = 1280;
      musicFilter.Q.value = 0.7;

      const musicGain = ctx.createGain();
      musicGain.gain.value = 0;
      musicFilter.connect(musicGain);
      musicGain.connect(ctx.destination);

      const sfxFilter = ctx.createBiquadFilter();
      sfxFilter.type = "lowpass";
      sfxFilter.frequency.value = 2400;
      sfxFilter.Q.value = 0.6;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = this.sfxVol;
      sfxFilter.connect(sfxGain);
      sfxGain.connect(ctx.destination);

      this.ctx = ctx;
      this.musicFilter = musicFilter;
      this.musicGain = musicGain;
      this.sfxFilter = sfxFilter;
      this.sfxGain = sfxGain;
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {
        // Autoplay restriction until user gesture
      });
    }

    return this.ctx;
  }

  private startVinylHush(ctx: AudioContext): void {
    if (this.hushSource || !this.musicFilter) return;

    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 1.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 650;
    bandpass.Q.value = 0.8;

    const hushGain = ctx.createGain();
    hushGain.gain.value = 0.04;

    source.connect(bandpass);
    bandpass.connect(hushGain);
    hushGain.connect(this.musicFilter);
    source.start();

    this.hushSource = source;
    this.hushGain = hushGain;
  }

  private stopVinylHush(): void {
    if (this.hushSource) {
      try {
        this.hushSource.stop();
        this.hushSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.hushSource = null;
    }
    if (this.hushGain) {
      this.hushGain.disconnect();
      this.hushGain = null;
    }
  }

  private triggerRhodesNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType = "triangle"
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private scheduleBeat(): void {
    const ctx = this.ctx;
    const dest = this.musicFilter;
    if (!ctx || !dest || !this.playing) return;

    const spec = SEASON_PROGRESSIONS[this.season];
    const barIndex = Math.floor(this.stepCount / 4) % spec.chords.length;
    const beatInBar = this.stepCount % 4;
    const now = ctx.currentTime + 0.02;
    const beatSec = 60 / spec.bpm;

    if (beatInBar === 0) {
      const chord = spec.chords[barIndex];
      const bassFreq = spec.bass[barIndex];

      // Warm root bass
      this.triggerRhodesNote(ctx, dest, bassFreq, now, beatSec * 3.8, 0.16, "sine");

      // Rhodes chord voicing (soft staggered strum)
      chord.forEach((freq, idx) => {
        this.triggerRhodesNote(
          ctx,
          dest,
          freq,
          now + idx * 0.035,
          beatSec * 3.7,
          0.065,
          "triangle"
        );
      });
    }

    // Gentle sparse café melody on beats 1, 2, or 3
    if (beatInBar === 1 || beatInBar === 3 || (beatInBar === 2 && this.stepCount % 8 === 2)) {
      const noteIndex = (barIndex * 2 + beatInBar) % spec.melody.length;
      const melodyFreq = spec.melody[noteIndex];
      this.triggerRhodesNote(
        ctx,
        dest,
        melodyFreq,
        now,
        beatSec * 1.45,
        spec.bellShimmer ? 0.048 : 0.038,
        "sine"
      );
      if (spec.bellShimmer && beatInBar === 3) {
        this.triggerRhodesNote(ctx, dest, melodyFreq * 2, now + 0.02, beatSec * 0.85, 0.014, "sine");
      }
    }

    this.stepCount += 1;
  }

  public async startMusic(season: SeasonThemeId, volume: number): Promise<boolean> {
    this.season = season;
    this.musicVol = Math.min(1, Math.max(0, volume));

    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return false;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(this.musicVol, now + 0.45);

    this.startVinylHush(ctx);

    if (this.playing) return true;
    this.playing = true;
    this.stepCount = 0;

    const spec = SEASON_PROGRESSIONS[this.season];
    const beatMs = Math.round((60 / spec.bpm) * 1000);
    this.scheduleBeat();
    this.stepTimer = window.setInterval(() => {
      this.scheduleBeat();
    }, beatMs);

    return true;
  }

  public stopMusic(): void {
    this.playing = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    }
    this.stopVinylHush();
  }

  public setSeason(season: SeasonThemeId): void {
    if (this.season === season) return;
    const prevBpm = SEASON_PROGRESSIONS[this.season].bpm;
    this.season = season;
    const nextBpm = SEASON_PROGRESSIONS[season].bpm;

    if (this.playing && prevBpm !== nextBpm && this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      const beatMs = Math.round((60 / nextBpm) * 1000);
      this.stepTimer = window.setInterval(() => {
        this.scheduleBeat();
      }, beatMs);
    }
  }

  public setMusicVolume(volume: number): void {
    this.musicVol = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.musicGain && this.playing) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(this.musicVol, now + 0.08);
    }
  }

  public setSfxVolume(volume: number): void {
    this.sfxVol = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setValueAtTime(this.sfxVol, now);
    }
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public playSfx(kind: SfxKind, enabled: boolean, volume: number): void {
    if (!enabled) return;
    const safeVol = Math.min(1, Math.max(0, volume));
    if (safeVol <= 0) return;

    this.sfxVol = safeVol;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxFilter || !this.sfxGain) return;
    if (ctx.state === "suspended") return;

    this.sfxGain.gain.setValueAtTime(safeVol, ctx.currentTime);
    const now = ctx.currentTime + 0.005;

    const tone = (
      freqStart: number,
      freqEnd: number,
      offsetSec: number,
      durationSec: number,
      peak: number,
      type: OscillatorType = "triangle"
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + offsetSec;
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      osc.connect(gain);
      gain.connect(this.sfxFilter!);
      osc.start(t0);
      osc.stop(t0 + durationSec + 0.02);
    };

    switch (kind) {
      case "tap":
        tone(420, 290, 0, 0.05, 0.14, "triangle");
        break;
      case "toggle":
        tone(380, 520, 0, 0.055, 0.15, "sine");
        tone(560, 620, 0.045, 0.06, 0.12, "triangle");
        break;
      case "coin":
        tone(987.77, 987.77, 0, 0.09, 0.16, "sine"); // B5
        tone(1318.51, 1318.51, 0.065, 0.2, 0.17, "triangle"); // E6
        break;
      case "sparkle":
        tone(523.25, 523.25, 0, 0.09, 0.12, "sine"); // C5
        tone(659.25, 659.25, 0.05, 0.09, 0.12, "sine"); // E5
        tone(783.99, 783.99, 0.1, 0.11, 0.13, "sine"); // G5
        tone(987.77, 987.77, 0.15, 0.22, 0.14, "triangle"); // B5
        break;
      case "success":
        tone(523.25, 523.25, 0, 0.14, 0.14, "triangle");
        tone(659.25, 659.25, 0.05, 0.15, 0.13, "triangle");
        tone(783.99, 783.99, 0.1, 0.18, 0.13, "sine");
        tone(1046.5, 1046.5, 0.15, 0.28, 0.15, "sine");
        break;
      case "delete":
        tone(260, 145, 0, 0.09, 0.15, "triangle");
        break;
      case "error":
        tone(210, 185, 0, 0.08, 0.14, "triangle");
        tone(175, 150, 0.09, 0.1, 0.14, "triangle");
        break;
    }
  }
}

export const cafeAudio = new CafeAudioEngine();
