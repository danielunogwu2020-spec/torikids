// ToriKids audio engine — narrator TTS + procedural ambient soundscape.
// Everything routes through a single shared AudioContext with separate
// narrator and ambient gain nodes so volumes can be adjusted live and
// the sleep timer can fade them out together.

type AmbientKind =
  | "forest"
  | "ocean"
  | "space"
  | "castle"
  | "village"
  | "sky"
  | "desert"
  | "night";

interface AmbientNodes {
  kind: AmbientKind;
  nodes: AudioNode[];
  sources: AudioScheduledSourceNode[];
}

class Engine {
  private ctx: AudioContext | null = null;
  private narratorGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private ambient: AmbientNodes | null = null;
  private narratorVol = 0.9;
  private ambientVol = 0.35;

  ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    // IMPORTANT: do NOT force sampleRate — Safari and some Chromium builds
    // silently fail to instantiate at 24 kHz. Use the device rate; PCM
    // buffers created at 24 kHz will be resampled by the AudioBufferSource.
    const ctx = new AC();
    this.ctx = ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 1;
    this.masterGain.connect(ctx.destination);
    this.narratorGain = ctx.createGain();
    this.narratorGain.gain.value = this.narratorVol;
    this.narratorGain.connect(this.masterGain);
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0;
    this.ambientGain.connect(this.masterGain);
    return ctx;
  }

  async unlock() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") await ctx.resume().catch(() => {});
  }



  setNarratorVolume(v: number) {
    this.narratorVol = v;
    if (this.narratorGain) this.narratorGain.gain.value = v;
  }
  getNarratorVolume() {
    return this.narratorVol;
  }
  setAmbientVolume(v: number) {
    this.ambientVol = v;
    if (this.ambientGain) {
      const ctx = this.ctx!;
      this.ambientGain.gain.cancelScheduledValues(ctx.currentTime);
      this.ambientGain.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.4);
    }
  }

  getNarratorGain() {
    return this.narratorGain!;
  }
  getContext() {
    return this.ctx!;
  }

  /* ---------- Ambient soundscape ---------- */

  private makeNoiseBuffer(ctx: AudioContext, seconds = 4, kind: "pink" | "brown" = "pink") {
    const len = seconds * ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    if (kind === "brown") {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
    } else {
      // pink-ish (Voss-McCartney lite)
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.15;
      }
    }
    return buf;
  }

  startAmbient(kindGuess: string | null | undefined) {
    const ctx = this.ensure();
    const kind = normalizeKind(kindGuess);
    if (this.ambient && this.ambient.kind === kind) return;
    this.stopAmbient();

    const nodes: AudioNode[] = [];
    const sources: AudioScheduledSourceNode[] = [];

    // Base filtered noise for atmosphere
    const preset = PRESETS[kind];
    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, 5, preset.noise);
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = preset.filter;
    noiseFilter.Q.value = 0.7;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = preset.noiseLevel;

    // Slow LFO on noise gain — like breathing / waves
    const lfo = ctx.createOscillator();
    lfo.frequency.value = preset.lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = preset.lfoDepth;
    lfo.connect(lfoGain).connect(noiseGain.gain);

    noise.connect(noiseFilter).connect(noiseGain).connect(this.ambientGain!);

    noise.start();
    lfo.start();
    sources.push(noise, lfo);
    nodes.push(noiseFilter, noiseGain, lfoGain);

    // Warm pad — detuned sines forming a soft chord
    if (preset.pad) {
      const padGain = ctx.createGain();
      padGain.gain.value = preset.padLevel;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 900;
      padFilter.Q.value = 0.5;
      padGain.connect(padFilter).connect(this.ambientGain!);

      // Slow amplitude LFO on pad too
      const padLfo = ctx.createOscillator();
      padLfo.frequency.value = 0.07;
      const padLfoGain = ctx.createGain();
      padLfoGain.gain.value = preset.padLevel * 0.4;
      padLfo.connect(padLfoGain).connect(padGain.gain);

      for (const freq of preset.pad) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const detune = ctx.createOscillator();
        detune.frequency.value = 0.15 + Math.random() * 0.2;
        const detuneAmp = ctx.createGain();
        detuneAmp.gain.value = 3;
        detune.connect(detuneAmp).connect(osc.detune);
        osc.connect(padGain);
        osc.start();
        detune.start();
        sources.push(osc, detune);
      }
      padLfo.start();
      sources.push(padLfo);
      nodes.push(padGain, padFilter, padLfoGain);
    }

    // Fade the ambient bus in
    const t = ctx.currentTime;
    this.ambientGain!.gain.cancelScheduledValues(t);
    this.ambientGain!.gain.setValueAtTime(0, t);
    this.ambientGain!.gain.linearRampToValueAtTime(this.ambientVol, t + 2.5);

    this.ambient = { kind, nodes, sources };
  }

  stopAmbient(fadeSeconds = 1.5) {
    if (!this.ambient || !this.ctx || !this.ambientGain) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(t);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, t);
    this.ambientGain.gain.linearRampToValueAtTime(0.0001, t + fadeSeconds);
    const dying = this.ambient;
    this.ambient = null;
    setTimeout(() => {
      for (const s of dying.sources) {
        try {
          s.stop();
        } catch {
          /* noop */
        }
      }
      for (const n of dying.nodes) {
        try {
          n.disconnect();
        } catch {
          /* noop */
        }
      }
    }, (fadeSeconds + 0.2) * 1000);
  }

  /* ---------- Sleep-timer fade of everything ---------- */
  fadeOutAll(seconds: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(t);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, t);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, t + seconds);
  }
  resetMaster() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(t);
    this.masterGain.gain.setValueAtTime(1, t);
  }
}

function normalizeKind(k: string | null | undefined): AmbientKind {
  const key = (k ?? "").toLowerCase();
  if (/(ocean|sea|beach|reef|coast|shore|water)/.test(key)) return "ocean";
  if (/(forest|jungle|wood|tree|meadow|garden)/.test(key)) return "forest";
  if (/(space|star|galaxy|planet|moon|cosmos)/.test(key)) return "space";
  if (/(castle|palace|kingdom|cottage|home|village|indoor)/.test(key)) return "castle";
  if (/(sky|cloud|air|wind|mountain)/.test(key)) return "sky";
  if (/(desert|sand|dune)/.test(key)) return "desert";
  if (/(night|dream|moonlight)/.test(key)) return "night";
  return "village";
}

interface Preset {
  noise: "pink" | "brown";
  filter: number;
  noiseLevel: number;
  lfoRate: number;
  lfoDepth: number;
  pad?: number[];
  padLevel: number;
}

// Frequencies in Hz. Pad chords are gentle sub-4-note voicings.
const PRESETS: Record<AmbientKind, Preset> = {
  forest:  { noise: "pink",  filter: 1600, noiseLevel: 0.18, lfoRate: 0.12, lfoDepth: 0.08, pad: [130.8, 196.0, 261.6], padLevel: 0.06 },
  ocean:   { noise: "brown", filter: 500,  noiseLevel: 0.35, lfoRate: 0.10, lfoDepth: 0.22, pad: [98.0, 146.8], padLevel: 0.05 },
  space:   { noise: "pink",  filter: 700,  noiseLevel: 0.08, lfoRate: 0.05, lfoDepth: 0.04, pad: [110.0, 164.8, 220.0, 329.6], padLevel: 0.10 },
  castle:  { noise: "brown", filter: 350,  noiseLevel: 0.12, lfoRate: 0.06, lfoDepth: 0.05, pad: [130.8, 196.0, 246.9], padLevel: 0.09 },
  village: { noise: "pink",  filter: 900,  noiseLevel: 0.10, lfoRate: 0.08, lfoDepth: 0.05, pad: [146.8, 220.0, 293.7], padLevel: 0.09 },
  sky:     { noise: "pink",  filter: 1200, noiseLevel: 0.14, lfoRate: 0.09, lfoDepth: 0.10, pad: [174.6, 261.6, 349.2], padLevel: 0.08 },
  desert:  { noise: "brown", filter: 700,  noiseLevel: 0.20, lfoRate: 0.07, lfoDepth: 0.12, pad: [123.5, 185.0], padLevel: 0.06 },
  night:   { noise: "pink",  filter: 800,  noiseLevel: 0.09, lfoRate: 0.07, lfoDepth: 0.04, pad: [130.8, 196.0, 261.6, 329.6], padLevel: 0.11 },
};

export const audioEngine = new Engine();

/* ---------- Narrator streaming (routed through narrator gain) ---------- */

export interface SpeakController {
  promise: Promise<void>;
  stop: () => void;
}

export function speak(text: string, voice: string): SpeakController {
  const ctrl = new AbortController();
  const sources = new Set<AudioBufferSourceNode>();
  let stopped = false;
  const fallbackUtterance =
    typeof window !== "undefined" && "SpeechSynthesisUtterance" in window
      ? new SpeechSynthesisUtterance(text)
      : null;
  if (fallbackUtterance) {
    fallbackUtterance.lang = "en-US";
    fallbackUtterance.rate = 0.86;
    fallbackUtterance.pitch = voice === "onyx" ? 0.82 : voice === "shimmer" ? 1.08 : 0.96;
    fallbackUtterance.volume = audioEngine.getNarratorVolume();
  }

  const stopSources = () => {
    stopped = true;
    ctrl.abort();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    for (const source of sources) {
      try {
        source.stop();
      } catch {
        /* noop */
      }
    }
    sources.clear();
  };

  const promise = (async () => {
    await audioEngine.unlock();
    const ctx = audioEngine.getContext();
    const narratorGain = audioEngine.getNarratorGain();
    let playhead = 0;
    let pending = new Uint8Array(0);
    let chunksPlayed = 0;

    const playChunk = (incoming: Uint8Array) => {
      if (stopped) return;
      const bytes = new Uint8Array(pending.length + incoming.length);
      bytes.set(pending);
      bytes.set(incoming, pending.length);
      const usable = bytes.length - (bytes.length % 2);
      pending = bytes.slice(usable);
      if (usable === 0) return;
      const samples = new Int16Array(bytes.buffer.slice(0, usable));
      const floats = Float32Array.from(samples, (s) => s / 32768);
      const buffer = ctx.createBuffer(1, floats.length, 24000);
      buffer.copyToChannel(floats, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(narratorGain);
      if (playhead === 0) playhead = ctx.currentTime + 0.08;
      else playhead = Math.max(playhead, ctx.currentTime);
      source.start(playhead);
      sources.add(source);
      source.onended = () => sources.delete(source);
      playhead += buffer.duration;
      chunksPlayed += 1;
    };

    const waitForScheduledAudio = async () => {
      const remainingMs = Math.max(0, (playhead - ctx.currentTime) * 1000 + 150);
      if (!remainingMs) return;
      await new Promise<void>((resolve, reject) => {
        const t = window.setTimeout(resolve, remainingMs);
        ctrl.signal.addEventListener(
          "abort",
          () => {
            window.clearTimeout(t);
            reject(new Error("abort"));
          },
          { once: true },
        );
      });
    };

    const playMp3Fallback = async () => {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, format: "mp3" }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(await res.text().catch(() => "TTS failed"));
      const audio = await ctx.decodeAudioData(await res.arrayBuffer());
      if (stopped) return;
      const source = ctx.createBufferSource();
      source.buffer = audio;
      source.connect(narratorGain);
      sources.add(source);
      source.onended = () => sources.delete(source);
      source.start(ctx.currentTime + 0.05);
      await new Promise<void>((resolve, reject) => {
        source.onended = () => {
          sources.delete(source);
          resolve();
        };
        ctrl.signal.addEventListener(
          "abort",
          () => {
            try {
              source.stop();
            } catch {
              /* noop */
            }
            sources.delete(source);
            reject(new Error("abort"));
          },
          { once: true },
        );
      });
    };

    const playBrowserSpeechFallback = async () => {
      if (!fallbackUtterance || !("speechSynthesis" in window)) {
        throw new Error("Narration is unavailable on this device right now.");
      }
      await new Promise<void>((resolve, reject) => {
        fallbackUtterance.onend = () => resolve();
        fallbackUtterance.onerror = () => reject(new Error("Narration could not start."));
        ctrl.signal.addEventListener(
          "abort",
          () => {
            window.speechSynthesis.cancel();
            reject(new Error("abort"));
          },
          { once: true },
        );
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(fallbackUtterance);
      });
    };

    let res: Response;
    try {
      res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, format: "sse" }),
        signal: ctrl.signal,
      });
    } catch {
      await playBrowserSpeechFallback();
      return;
    }
    if (!res.ok || !res.body) {
      await playBrowserSpeechFallback();
      return;
    }

    const handleEventBlock = (evt: string) => {
      for (const line of evt.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data) continue;
        try {
          const payload = JSON.parse(data) as { type: string; audio?: string };
          if (payload.type === "speech.audio.delta" && payload.audio) {
            const bin = atob(payload.audio);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            playChunk(arr);
          }
        } catch {
          /* ignore malformed event chunks */
        }
      }
    };

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf = (buf + value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      let idx: number;
      while ((idx = buf.indexOf("\n\n")) !== -1) {
        const evt = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        handleEventBlock(evt);
      }
    }
    if (buf.trim()) handleEventBlock(buf);
    if (chunksPlayed === 0) {
      try {
        await playMp3Fallback();
      } catch {
        await playBrowserSpeechFallback();
      }
    } else {
      await waitForScheduledAudio();
    }
  })();
  return { promise, stop: stopSources };
}
