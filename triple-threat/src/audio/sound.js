/** Plays effects, the announcer and music. Stays silent, without complaint, until the browser allows sound. */
import { bytes, json } from '../render/files.js';
import { cuesFor } from './cues.js';

const curve = level => (level / 10) ** 1.6; // sliders feel even this way

export class Sound {
  constructor(options) {
    Object.assign(this, { options, ctx: null, clips: new Map(), index: null, track: null, wanted: null, last: new Map(), voiceEnds: 0 });
  }

  /** Must be called from a click or key press; browsers insist. */
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    const ctx = this.ctx = new Context({ latencyHint: 'interactive' });
    const limit = ctx.createDynamicsCompressor();
    Object.assign(limit.threshold, { value: -9 }); limit.ratio.value = 8; limit.attack.value = 0.002; limit.release.value = 0.16;
    limit.connect(ctx.destination);
    this.buses = Object.fromEntries(['music', 'sounds', 'voice'].map(name => { const bus = ctx.createGain(); bus.connect(limit); return [name, bus]; }));
    this.duck = ctx.createGain(); this.duck.connect(this.buses.music);
    this.level(this.options);
    if (this.wanted) { const name = this.wanted; this.wanted = null; this.music(name); }
    this.prepare();
  }

  /** Apply the volume settings. */
  level({ music, sounds }) {
    if (!this.ctx) return;
    this.buses.music.gain.value = curve(music) * 1.1; this.buses.sounds.gain.value = curve(sounds) * 1.15; this.buses.voice.gain.value = curve(sounds) * 1.35;
  }

  asleep(yes) { if (!this.ctx) return; if (yes) this.ctx.suspend(); else this.ctx.resume(); }

  /** Turn the music down while the game is paused. */
  quiet(yes) { if (this.ctx) this.duck.gain.setTargetAtTime(yes ? 0.3 : 1, this.ctx.currentTime, 0.12); }

  /** Fetch and unpack all effects, plus one piece of music. */
  async prepare(track) {
    if (!this.ctx) return;
    this.index ??= await json('sound/index.json').catch(() => ({ clips: [], music: {} }));
    await Promise.all([...this.index.clips.map(name => this.#clip(name)), track && this.#clip(`music-${track}`)]);
  }

  async #clip(name) {
    if (!this.clips.has(name)) {
      this.clips.set(name, (async () => {
        const data = await bytes(`sound/${name}.mp3`), copy = data.slice().buffer;
        const loop = name.startsWith('music-') && this.index?.music[name.slice(6)], raw = await this.ctx.decodeAudioData(copy);
        const buffer = loop ? seamless(raw, loop) : trimmed(this.ctx, raw);
        this.clips.set(name, buffer);
        return buffer;
      })().catch(() => { this.clips.set(name, null); return null; }));
    }
    return this.clips.get(name);
  }

  /** @param {{volume?:number, rate?:number, pan?:number, bus?:string}} [o] */
  play(name, { volume = 1, rate = 1, pan = 0, bus = 'sounds' } = {}) {
    const { ctx } = this, buffer = this.clips.get(name);
    if (!ctx || !buffer || buffer instanceof Promise) return null;
    const now = ctx.currentTime;
    if (now - (this.last.get(name) ?? -1) < 0.03) return null; // two at once would only be louder
    this.last.set(name, now);
    const source = ctx.createBufferSource(), gain = ctx.createGain(); let end = gain;
    source.buffer = buffer; source.playbackRate.value = rate; gain.gain.value = volume;
    source.connect(gain);
    if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = Math.max(-0.75, Math.min(0.75, pan)); gain.connect(end); }
    end.connect(this.buses[bus]);
    source.start();
    return source;
  }

  /** The announcer. A new line cuts off the one before. */
  say(name) {
    const { ctx } = this;
    if (this.voice) { try { this.voice.stop(); } catch { /* already over */ } }
    this.voice = this.play(`say-${name}`, { bus: 'voice' });
    if (this.voice && this.track) { // music steps back for a moment
      const { gain } = this.duck, now = ctx.currentTime, long = this.voice.buffer.duration;
      gain.cancelScheduledValues(now); gain.setTargetAtTime(0.55, now, 0.05); gain.setTargetAtTime(1, now + long, 0.2);
    }
  }

  hush() { this.quiet(false); }

  /** Start a piece of music, or none. The same piece keeps playing across screens. */
  async music(name) {
    if (name === this.wanted) return;
    this.wanted = name;
    if (!this.ctx) return;
    if (this.track) { const { source, gain } = this.track, now = this.ctx.currentTime; gain.gain.setTargetAtTime(0, now, 0.12); source.stop(now + 0.8); this.track = null; }
    if (!name) return;
    this.index ??= await json('sound/index.json').catch(() => ({ clips: [], music: {} }));
    const buffer = await this.#clip(`music-${name}`), loop = this.index.music[name];
    if (!buffer || this.wanted !== name) return;
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = buffer;
    if (loop) { source.loop = true; source.loopStart = loop[0]; source.loopEnd = loop[1]; }
    source.connect(gain); gain.connect(this.duck);
    source.start();
    this.track = { source, gain };
  }

  /** Everything a tick of a match should sound like. */
  follow(events, match, cam) {
    if (!this.ctx) return;
    for (const e of events) for (const { name, volume, rate, x, voice } of cuesFor(e)) {
      if (voice) this.say(name); else this.play(name, { volume, rate, pan: x == null ? 0 : (x - cam) / 420 });
    }
  }
}

/** Blend the last moments of a loop into what comes just before its start, so that the jump back cannot click. */
function seamless(buffer, [start, end]) {
  const rate = buffer.sampleRate, from = Math.round(start * rate), to = Math.round(end * rate), n = Math.min(Math.round(0.03 * rate), from);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < n && to - n + i < d.length; i++) { const k = i / n; d[to - n + i] = d[to - n + i] * (1 - k) + d[from - n + i] * k; }
  }
  return buffer;
}

/** MP3 files start with a sliver of silence that would make every sound late. */
function trimmed(ctx, buffer) {
  const first = buffer.getChannelData(0); let start = 0;
  while (start < first.length && Math.abs(first[start]) < 0.0012) start++;
  start = Math.max(0, start - 24);
  if (start < 200 || start >= first.length - 100 || buffer.duration > 12) return buffer;
  const out = ctx.createBuffer(buffer.numberOfChannels, buffer.length - start, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) out.copyToChannel(buffer.getChannelData(c).subarray(start), c);
  return out;
}
