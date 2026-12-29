import type { Preferences } from "./settings/Settings";
let context: AudioContext | undefined,
  master: GainNode,
  wind: BiquadFilterNode,
  noise: AudioBuffer;
export function audio(p: Preferences, pause: boolean, bright = false) {
  try {
    if (!context) {
      if (!p.sound || pause || !navigator.userActivation?.hasBeenActive) return;
      const c = (context = new AudioContext());
      master = c.createGain();
      master.gain.value = 0;
      master.connect(c.destination);
      noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
      const raw = noise.getChannelData(0);
      for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(),
        amb = c.createGain();
      wind = c.createBiquadFilter();
      wind.type = "lowpass";
      amb.gain.value = 0.135;
      src.buffer = noise;
      src.loop = true;
      src.connect(wind).connect(amb).connect(master);
      src.start();
    }
    const c = context;
    wind.frequency.setTargetAtTime(bright ? 440 : 3200, c.currentTime, 0.5);
    master.gain.setTargetAtTime(
      p.sound && !pause ? p.volume / 100 : 0,
      c.currentTime,
      0.05,
    );
    if (pause || !p.sound) void c.suspend().catch(() => {});
    else void c.resume().catch(() => {});
  } catch {
    context = undefined;
  }
}
export function effect(kind: string) {
  const c = context;
  if (!c || c.state !== "running") return;
  const specs: Record<string, number[]> = {
    tear: [3100, 0.4],
    burn: [4100, 1.8],
    shredder: [550, 1.4],
    explosion: [150, 1.6],
    rocket: [350, 2],
    blackHole: [95, 2],
    write: [4500, 0.06],
    bird: [2400, 0.18],
    thunder: [130, 2.4],
  };
  const [freq = 1000, duration = 0.18] = specs[kind] ?? [];
  const now = c.currentTime;
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(
    kind === "bird" ? 0.045 : kind === "write" ? 0.08 : 0.42,
    now + 0.017,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gain.connect(master);
  if (kind === "bird") {
    const bird = c.createOscillator();
    bird.frequency.value = freq;
    bird.frequency.exponentialRampToValueAtTime(3700, now + 0.09);
    bird.connect(gain);
    bird.start();
    bird.stop(now + duration);
    return;
  }
  const src = c.createBufferSource(),
    filter = c.createBiquadFilter();
  src.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.frequency.exponentialRampToValueAtTime(
    kind === "rocket" ? 1500 : freq * 0.45,
    now + duration,
  );
  if (kind === "shredder" || kind === "burn")
    for (let t = 0.06; t < duration; t += 0.043)
      gain.gain.setTargetAtTime(0.1 + Math.random() * 0.27, now + t, 0.008);
  src.connect(filter).connect(gain);
  src.start(now, Math.random() * 0.3);
  src.stop(now + duration);
}
export function microphone(
  onLevel: (v: number) => void,
  onEnd: (failed: boolean) => void,
) {
  let closed = false,
    stream: MediaStream | undefined,
    ctx: AudioContext | undefined,
    frame = 0;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  function stop(failed = false) {
    if (closed) return;
    closed = true;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((t) => t.stop());
    void ctx?.close().catch(() => {});
    onEnd(failed);
  }
  async function start() {
    try {
      if (closed) return;
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = media;
      timeout = setTimeout(() => stop(false), 15000);
      const c = (ctx = new AudioContext()),
        node = c.createAnalyser();
      node.fftSize = 1024;
      c.createMediaStreamSource(media).connect(node);
      const samples = new Float32Array(node.fftSize);
      let v = 0;
      const tick = () => {
        if (closed) return;
        node.getFloatTimeDomainData(samples);
        let energy = 0;
        for (const x of samples) energy += x * x;
        v = 0.8 * v + 0.2 * Math.min(1, Math.sqrt(energy / samples.length) * 7);
        onLevel(v);
        frame = requestAnimationFrame(tick);
      };
      media.getTracks().forEach((t) => (t.onended = () => stop()));
      await c.resume();
      tick();
    } catch {
      stop(true);
    }
  }
  void Promise.resolve().then(start);
  return () => stop();
}
