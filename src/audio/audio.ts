import { SONGS, parseTrack, type Inst, type Ev } from './songs.ts';
import { BELLS, ORGAN_NOTES } from '../data/bells.ts';
import { clamp } from '../core/math.ts';

export type Sfx =
  | 'pas' | 'pasEau' | 'pasPierre' | 'pelle' | 'sable' | 'prise' | 'sous' | 'plouf' | 'coup' | 'filet' | 'conque' | 'echo'
  | 'pompe' | 'mal' | 'crabe' | 'mouette' | 'bouge' | 'ok' | 'non' | 'coffre' | 'quete' | 'marteau' | 'levier' | 'gargouille'
  | 'vague' | 'evanoui' | 'relique' | 'reveil' | 'choc' | 'texte' | 'carillon';

/** Ce que le jeu demande au son ; muet dans les tests. */
export interface Sound {
  sfx(s: Sfx, vol?: number, pitch?: number): void;
  bell(n: number): void;
  organ(n: number): void;
  music(id: string): void;
  /** Proximité de la mer et urgence, 0..1. */
  ambience(sea: number, danger: number, wind: number): void;
}
export const SILENT: Sound = { sfx() {}, bell() {}, organ() {}, music() {}, ambience() {} };

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class WebSound implements Sound {
  private ctx: AudioContext | null = null;
  private mus!: GainNode;
  private fx!: GainNode;
  private rev!: ConvolverNode;
  private noise!: AudioBuffer;
  private sea?: { g: GainNode; f: BiquadFilterNode };
  private wind?: GainNode;
  private song = '';
  private want = '';
  private tracks: { inst: Inst; vol: number; len: number; ev: Ev[]; bus: GainNode }[] = [];
  private bus?: GainNode;
  private step = 0;
  private next = 0;
  private danger = 0;
  private beat = 0;
  private vols = { music: 0.6, sfx: 0.8, mute: false };
  private last: Partial<Record<Sfx, number>> = {};

  /** Les navigateurs n'autorisent le son qu'après un geste. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const c = (this.ctx = new AudioContext());
      const comp = c.createDynamicsCompressor();
      comp.connect(c.destination);
      this.mus = c.createGain();
      this.fx = c.createGain();
      this.mus.connect(comp);
      this.fx.connect(comp);
      const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate));
      const d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const q = ir.getChannelData(ch);
        for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2;
      }
      this.rev = c.createConvolver();
      this.rev.buffer = ir;
      const rg = c.createGain();
      rg.gain.value = 0.42;
      this.rev.connect(rg).connect(comp);
      const loop = (f: number, type: BiquadFilterType, q: number) => {
        const s = c.createBufferSource();
        s.buffer = n;
        s.loop = true;
        const fl = c.createBiquadFilter();
        fl.type = type;
        fl.frequency.value = f;
        fl.Q.value = q;
        const g = c.createGain();
        g.gain.value = 0;
        s.connect(fl).connect(g).connect(this.fx);
        s.start();
        return { g, f: fl };
      };
      this.sea = loop(500, 'lowpass', 0.4);
      this.wind = loop(700, 'bandpass', 3).g;
      this.setVolumes(this.vols.music, this.vols.sfx, this.vols.mute);
      if (this.want) this.music(this.want);
    } catch {
      this.ctx = null;
    }
  }
  setVolumes(music: number, sfx: number, mute: boolean) {
    this.vols = { music, sfx, mute };
    if (!this.ctx) return;
    this.mus.gain.value = mute ? 0 : music * 0.7;
    this.fx.gain.value = mute ? 0 : sfx * 0.8;
  }
  suspend(on: boolean) {
    if (!this.ctx) return;
    void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  private env(t: number, a: number, peak: number, d: number, out: AudioNode, wet = 0) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(out);
    if (wet) {
      const w = this.ctx!.createGain();
      w.gain.value = wet * (out === this.fx ? (this.vols.mute ? 0 : this.vols.sfx) : this.vols.mute ? 0 : this.vols.music);
      g.connect(w).connect(this.rev);
    }
    return g;
  }
  private osc(type: OscillatorType, f: number, t: number, len: number, dst: AudioNode, to?: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    o.connect(dst);
    o.start(t);
    o.stop(t + len + 0.05);
    return o;
  }
  private hiss(t: number, len: number, freq: number, type: BiquadFilterType, vol: number, to?: number, q = 1, wet = 0) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
    s.connect(f).connect(this.env(t, 0.005, vol, len, this.fx, wet));
    s.start(t, Math.random());
    s.stop(t + len + 0.05);
  }

  private note(inst: Inst, m: number, t: number, len: number, vol: number, out: AudioNode) {
    const f = hz(m), c = this.ctx!;
    if (inst === 'harpe') {
      const g = this.env(t, 0.004, vol * 0.5, Math.max(0.5, len * 1.4), out, 0.5);
      this.osc('triangle', f, t, 1.4, g);
      this.osc('square', f * 2, t, 0.12, this.env(t, 0.002, vol * 0.06, 0.1, out));
    } else if (inst === 'flute') {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.28, t + 0.06);
      g.gain.setValueAtTime(vol * 0.24, t + len * 0.75);
      g.gain.linearRampToValueAtTime(0.0001, t + len + 0.06);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = f * 3.2;
      lp.connect(g);
      g.connect(out);
      const w = c.createGain();
      w.gain.value = 0.35 * (this.vols.mute ? 0 : this.vols.music);
      g.connect(w).connect(this.rev);
      const o = this.osc('square', f, t, len + 0.05, lp);
      const v = c.createOscillator(), vg = c.createGain();
      v.frequency.value = 5.2;
      vg.gain.setValueAtTime(0, t);
      vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, len));
      v.connect(vg).connect(o.frequency);
      v.start(t);
      v.stop(t + len + 0.1);
    } else if (inst === 'nappe') {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 640;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.24, t + len * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + len * 1.15);
      lp.connect(g).connect(out);
      this.osc('sawtooth', f, t, len * 1.15, lp).detune.value = -6;
      this.osc('sawtooth', f, t, len * 1.15, lp).detune.value = 7;
      this.osc('triangle', f / 2, t, len * 1.15, lp);
    } else if (inst === 'basse') {
      this.osc('triangle', f, t, len, this.env(t, 0.01, vol * 0.5, len * 1.1, out));
    } else if (inst === 'cloche') this.chime(f, t, vol * 0.4, 2.2, out);
    else {
      this.osc('sine', f * 1.6, t, 0.3, this.env(t, 0.005, vol * 0.8, 0.28, out), f * 0.7);
    }
  }
  private chime(f: number, t: number, vol: number, len: number, out: AudioNode) {
    for (const [r, v, d] of [[0.5, 0.35, 1.3], [1, 1, 1], [1.19, 0.4, 0.7], [2, 0.5, 0.6], [2.74, 0.3, 0.4], [5.4, 0.12, 0.15]]) this.osc('sine', f * r, t, len * d, this.env(t, 0.003, vol * v * 0.5, len * d, out, 0.6));
  }
  bell(n: number) {
    if (this.ctx) this.chime(hz(n > 4 ? 45 : BELLS[n].note), this.ctx.currentTime, 0.7, 4.5, this.fx);
  }
  organ(n: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, f = hz(ORGAN_NOTES[n]);
    for (const [r, v] of [[1, 0.3], [2, 0.12], [3, 0.05]]) this.osc('triangle', f * r, t, 1.2, this.env(t, 0.05, v, 1.2, this.fx, 0.8));
    this.hiss(t, 0.7, f * 2, 'bandpass', 0.12, undefined, 9);
  }

  music(id: string) {
    this.want = id;
    if (!this.ctx || this.song === id) return;
    const t = this.ctx.currentTime;
    if (this.bus) {
      const b = this.bus;
      b.gain.cancelScheduledValues(t);
      b.gain.setValueAtTime(b.gain.value, t);
      b.gain.linearRampToValueAtTime(0, t + 1.4);
      setTimeout(() => b.disconnect(), 6000);
    }
    this.song = id;
    this.tracks = [];
    this.bus = undefined;
    const s = SONGS[id];
    if (!s) return;
    const bus = (this.bus = this.ctx.createGain());
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(1, t + 1.2);
    bus.connect(this.mus);
    this.tracks = s.tracks.map((k) => ({ inst: k.inst, vol: k.vol, ...parseTrack(k.notes), bus }));
    this.step = 0;
    this.next = t + 0.25;
  }
  ambience(sea: number, danger: number, wind: number) {
    this.danger = danger;
    if (!this.ctx || !this.sea || !this.wind) return;
    const t = this.ctx.currentTime;
    const swell = 0.62 + 0.38 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1);
    this.sea.g.gain.setTargetAtTime(clamp(sea, 0, 1) * 0.3 * swell, t, 0.25);
    this.sea.f.frequency.setTargetAtTime(280 + sea * 900 * swell, t, 0.3);
    this.wind.gain.setTargetAtTime(wind * 0.05 * (0.6 + 0.4 * Math.sin(t * 0.37)), t, 0.5);
  }
  /** À appeler à chaque image : planifie les notes à venir. */
  update() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.danger > 0.02 && c.currentTime > this.beat) {
      const t = Math.max(c.currentTime, this.beat);
      for (const d of [0, 0.19]) this.osc('sine', 72, t + d, 0.2, this.env(t + d, 0.01, 0.5 * this.danger, 0.2, this.fx), 40);
      this.beat = t + 1.25 - this.danger * 0.55;
    }
    const s = SONGS[this.song];
    if (!s || !this.tracks.length) return;
    const dt = 60 / s.bpm / 1;
    if (this.next < c.currentTime - 1) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      for (const k of this.tracks) {
        const p = this.step % k.len;
        for (const e of k.ev) if (e.at === p) this.note(k.inst, e.midi, this.next, e.len * dt, k.vol, k.bus);
      }
      this.step++;
      this.next += dt;
    }
  }

  sfx(s: Sfx, vol = 1, pitch = 1) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    if (t - (this.last[s] ?? -1) < 0.03) return;
    this.last[s] = t;
    const fx = this.fx;
    const tone = (type: OscillatorType, f: number, len: number, v: number, to?: number, at = 0, wet = 0) =>
      this.osc(type, f * pitch, t + at, len, this.env(t + at, 0.004, v * vol, len, fx, wet), to ? to * pitch : undefined);
    const r = 0.92 + Math.random() * 0.16;
    switch (s) {
      case 'pas': this.hiss(t, 0.07, 1500 * r, 'bandpass', 0.1 * vol, 600, 1.2); break;
      case 'pasPierre': this.hiss(t, 0.05, 2600 * r, 'bandpass', 0.09 * vol, undefined, 3); break;
      case 'pasEau': this.hiss(t, 0.16, 900 * r, 'bandpass', 0.2 * vol, 2200, 1.5); break;
      case 'pelle': this.hiss(t, 0.14, 2600 * r, 'bandpass', 0.42 * vol, 500, 1.4); tone('triangle', 130 * r, 0.09, 0.32, 70); break;
      case 'sable': this.hiss(t, 0.2, 1200 * r, 'lowpass', 0.4 * vol, 300); break;
      case 'coup': this.hiss(t, 0.12, 900, 'bandpass', 0.22 * vol, 2600, 1.2); break;
      case 'filet': this.hiss(t, 0.2, 700, 'bandpass', 0.24 * vol, 3000, 1.6); break;
      case 'prise': tone('triangle', 520, 0.09, 0.3, 780); tone('triangle', 780, 0.16, 0.26, 1040, 0.07); break;
      case 'sous': tone('square', 1180, 0.05, 0.09); tone('square', 1570, 0.18, 0.09, undefined, 0.05); break;
      case 'plouf': this.hiss(t, 0.4, 700, 'bandpass', 0.5 * vol, 2400, 0.8); tone('sine', 240, 0.2, 0.3, 90); break;
      case 'conque': tone('sawtooth', 146, 1.1, 0.13, 155, 0, 0.7); tone('triangle', 293, 1.1, 0.2, 310, 0, 0.7); break;
      case 'echo': tone('sine', 660, 0.5, 0.3 * vol, 640, 0, 0.9); break;
      case 'pompe': this.hiss(t, 0.25, 400, 'lowpass', 0.3 * vol, 900); tone('square', 90, 0.1, 0.07, 60); break;
      case 'mal': tone('sawtooth', 300, 0.22, 0.2, 110); this.hiss(t, 0.12, 1200, 'lowpass', 0.3); break;
      case 'choc': tone('sine', 110, 0.5, 0.7, 34); this.hiss(t, 0.35, 700, 'lowpass', 0.6, 120, 1, 0.3); break;
      case 'crabe': for (const d of [0, 0.05, 0.1]) this.hiss(t + d, 0.03, 3400, 'bandpass', 0.2 * vol, undefined, 6); break;
      case 'mouette': tone('sawtooth', 1150, 0.22, 0.07 * vol, 780, 0, 0.5); tone('sawtooth', 1050, 0.3, 0.07 * vol, 680, 0.24, 0.5); break;
      case 'bouge': tone('triangle', 620, 0.04, 0.16); break;
      case 'ok': tone('triangle', 660, 0.06, 0.2); tone('triangle', 990, 0.1, 0.2, undefined, 0.05); break;
      case 'non': tone('square', 190, 0.12, 0.08, 140); break;
      case 'texte': tone('triangle', 420 * r, 0.03, 0.07 * vol); break;
      case 'coffre': tone('triangle', 200, 0.14, 0.3, 320); [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, 0.24, 0.2, undefined, 0.1 + i * 0.07, 0.5)); break;
      case 'relique': [587, 880, 784, 1175].forEach((f, i) => this.chime(f, t + i * 0.13, 0.32 * vol, 1.3, fx)); break;
      case 'quete': [392, 523, 659, 784].forEach((f, i) => tone('square', f, 0.2, 0.09, undefined, i * 0.1, 0.5)); break;
      case 'marteau': for (const d of [0, 0.22, 0.44]) { this.hiss(t + d, 0.05, 2200, 'bandpass', 0.5, undefined, 3); tone('triangle', 260, 0.08, 0.4, 150, d); } break;
      case 'levier': tone('square', 120, 0.3, 0.14, 60); this.hiss(t, 0.5, 300, 'lowpass', 0.6, 90, 1, 0.4); break;
      case 'gargouille': for (let i = 0; i < 6; i++) tone('sine', 180 + Math.random() * 260, 0.1, 0.14 * vol, 420, i * 0.08); break;
      case 'vague': this.hiss(t, 4.5, 160, 'lowpass', 1.3, 1500, 0.5, 0.4); tone('sine', 46, 4, 0.8, 30); break;
      case 'evanoui': tone('triangle', 440, 1.2, 0.3, 90, 0, 0.7); break;
      case 'reveil': [330, 392, 494].forEach((f, i) => tone('triangle', f, 0.5, 0.16, undefined, i * 0.16, 0.6)); break;
      case 'carillon': this.chime(294, t, 0.5 * vol, 2.5, fx); break;
    }
  }
}
