import { SoundscapeType } from '../types';

class CalmingSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private currentType: SoundscapeType = 'off';
  private volume = 0.42;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private clearActiveSources() {
    this.activeTimers.forEach((id) => window.clearInterval(id));
    this.activeTimers = [];

    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.activeNodes = [];
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, kind: 'pink' | 'brown'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      if (kind === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 2.8;
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
          b6 = white * 0.115926;
        }
      }
    }
    return buffer;
  }

  public setSoundscape(type: SoundscapeType, targetVolume?: number) {
    if (typeof targetVolume === 'number') {
      this.volume = Math.max(0, Math.min(1, targetVolume));
    }

    if (type === this.currentType && type !== 'off') {
      this.setVolume(this.volume);
      return;
    }

    this.currentType = type;

    if (type === 'off') {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.25);
        window.setTimeout(() => {
          if (this.currentType === 'off') {
            this.clearActiveSources();
          }
        }, 700);
      } else {
        this.clearActiveSources();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.clearActiveSources();

    const sceneGain = ctx.createGain();
    sceneGain.gain.value = 1;
    sceneGain.connect(this.masterGain);
    this.activeNodes.push(sceneGain);

    if (type === 'rain') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 5, 'pink');
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1450;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 240;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.6;

      source.connect(lowpass);
      lowpass.connect(highpass);
      highpass.connect(rainGain);
      rainGain.connect(sceneGain);
      source.start();

      // Soft warm undertone beneath the rain
      const warmSub = ctx.createBufferSource();
      warmSub.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
      warmSub.loop = true;
      const subFilter = ctx.createBiquadFilter();
      subFilter.type = 'lowpass';
      subFilter.frequency.value = 320;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.28;
      warmSub.connect(subFilter);
      subFilter.connect(subGain);
      subGain.connect(sceneGain);
      warmSub.start();

      this.activeNodes.push(source, lowpass, highpass, rainGain, warmSub, subFilter, subGain);
    } else if (type === 'ocean') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 6, 'brown');
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.45;

      // Slow wave swell LFO (~0.11Hz = ~9s tide cycle)
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;

      const lfoFilterDepth = ctx.createGain();
      lfoFilterDepth.gain.value = 260;

      const lfoAmpDepth = ctx.createGain();
      lfoAmpDepth.gain.value = 0.22;

      lfo.connect(lfoFilterDepth);
      lfoFilterDepth.connect(filter.frequency);
      lfo.connect(lfoAmpDepth);
      lfoAmpDepth.connect(waveGain.gain);

      source.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(sceneGain);

      source.start();
      lfo.start();
      this.activeNodes.push(source, filter, waveGain, lfo, lfoFilterDepth, lfoAmpDepth);
    } else if (type === 'bowls') {
      // Gentle singing bowl resonance with periodic soft swells
      const strikeBowl = (fundamental: number, gainPeak: number) => {
        if (!this.ctx || this.currentType !== 'bowls') return;
        const now = this.ctx.currentTime;
        const partials = [
          { ratio: 1, amp: 1 },
          { ratio: 1.004, amp: 0.45 }, // gentle meditative beating
          { ratio: 2.756, amp: 0.16 }, // singing bowl harmonic partial
        ];
        partials.forEach(({ ratio, amp }) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = fundamental * ratio;

          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(gainPeak * amp, now + 1.8);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 11.5);

          osc.connect(g);
          g.connect(sceneGain);
          osc.start(now);
          osc.stop(now + 12);
        });
      };

      const notes = [174.61, 220, 261.63, 329.63, 392.0]; // F3, A3, C4, E4, G4
      let step = 0;
      strikeBowl(notes[0], 0.14);
      const timerId = window.setInterval(() => {
        step = (step + 1) % notes.length;
        strikeBowl(notes[step], 0.12);
      }, 7200);
      this.activeTimers.push(timerId);
    } else if (type === 'drone') {
      // Warm harmonic velvet pad in open fifths (C3, G3, D4, E4)
      const freqs = [130.81, 196.0, 293.66, 329.63];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? 'sine' : 'triangle';
        osc.frequency.value = f;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 540;

        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.12 : idx === 1 ? 0.08 : 0.035;

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.07 + idx * 0.025;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = g.gain.value * 0.35;
        lfo.connect(lfoGain);
        lfoGain.connect(g.gain);

        osc.connect(filter);
        filter.connect(g);
        g.connect(sceneGain);

        osc.start();
        lfo.start();
        this.activeNodes.push(osc, filter, g, lfo, lfoGain);
      });
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume * 0.65, now, 0.45);
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.ctx && this.masterGain && this.currentType !== 'off') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.volume * 0.65, now, 0.15);
    }
  }

  public playGentleChime(pitch: 'soft' | 'swap' | 'complete' = 'soft') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreq = pitch === 'complete' ? 528 : pitch === 'swap' ? 432 : 396;
    const out = ctx.createGain();
    out.gain.value = Math.max(0.18, this.volume * 0.45);
    out.connect(ctx.destination);

    [
      { ratio: 1, amp: 0.45, dur: 4.5 },
      { ratio: 2.0, amp: 0.14, dur: 3.0 },
      { ratio: 2.756, amp: 0.08, dur: 2.4 },
    ].forEach(({ ratio, amp, dur }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }
}

export const soundEngine = new CalmingSoundEngine();
