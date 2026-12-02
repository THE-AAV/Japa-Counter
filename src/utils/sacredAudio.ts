class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private droneMasterGain: GainNode | null = null;
  private droneOscillators: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  private isDroneActive = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playBeadClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Warm wooden Rudraksha bead resonance
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMalaBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Sacred 432 Hz singing bronze bell harmonics
    const partials = [
      { freq: 432, amp: 0.16, decay: 2.4 },
      { freq: 864, amp: 0.08, decay: 1.6 },
      { freq: 1296, amp: 0.04, decay: 1.1 },
      { freq: 216, amp: 0.1, decay: 2.8 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    });
  }

  public startDrone(volume = 0.45, baseHz = 432): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.isDroneActive) {
      this.setDroneVolume(volume);
      return;
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(Math.max(0.01, volume * 0.16), now + 1.2);

    // Subtle low-pass filter for warm temple tanpura ambience
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);

    // Slow breathing LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.18, now);
    lfoGain.gain.setValueAtTime(140, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Sa - Pa - Sa tanpura drone tuned to 432 Hz reference (Sa = 108 Hz / 216 Hz / Pa = 324 Hz / Sa = 432 Hz)
    const freqs = [baseHz / 4, baseHz / 2, (baseHz / 4) * 3, baseHz];
    const oscs: OscillatorNode[] = [];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime(idx === 1 ? -2 : idx === 2 ? 2 : 0, now);

      oscGain.gain.setValueAtTime(idx === 3 ? 0.18 : 0.32, now);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(now);
      oscs.push(osc);
    });

    this.droneMasterGain = masterGain;
    this.droneOscillators = oscs;
    this.lfoOsc = lfo;
    this.isDroneActive = true;
  }

  public setDroneVolume(volume: number): void {
    if (!this.ctx || !this.droneMasterGain || !this.isDroneActive) return;
    const now = this.ctx.currentTime;
    this.droneMasterGain.gain.setTargetAtTime(Math.max(0.005, volume * 0.16), now, 0.15);
  }

  public stopDrone(): void {
    if (!this.ctx || !this.isDroneActive) return;
    const now = this.ctx.currentTime;
    const master = this.droneMasterGain;
    const oscs = [...this.droneOscillators];
    const lfo = this.lfoOsc;

    if (master) {
      master.gain.setTargetAtTime(0.0001, now, 0.25);
    }

    setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      if (lfo) {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {
          // ignore
        }
      }
      if (master) {
        try {
          master.disconnect();
        } catch {
          // ignore
        }
      }
    }, 400);

    this.droneMasterGain = null;
    this.droneOscillators = [];
    this.lfoOsc = null;
    this.isDroneActive = false;
  }
}

export const sacredAudio = new SacredAudioEngine();
