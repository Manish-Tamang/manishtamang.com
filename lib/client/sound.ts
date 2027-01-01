type Tone = { from: number; to?: number; length: number; gain: number; type?: OscillatorType; delay?: number }
type Noise = { noise: number; to?: number; q?: number; length: number; gain: number; delay?: number }

const sounds = {
  tick: [{ from: 880, length: 0.035, gain: 0.025 }],
  note: [
    { from: 523, length: 0.22, gain: 0.11, type: "triangle" },
    { from: 1046, length: 0.12, gain: 0.04 },
  ],
  tap: [
    { noise: 3200, q: 1.5, length: 0.012, gain: 0.12 },
    { from: 420, to: 260, length: 0.04, gain: 0.05 },
  ],
  on: [
    { noise: 4200, q: 2, length: 0.012, gain: 0.18 },
    { from: 340, to: 520, length: 0.05, gain: 0.06, type: "triangle" },
  ],
  off: [
    { noise: 2600, q: 2, length: 0.014, gain: 0.18 },
    { from: 420, to: 240, length: 0.05, gain: 0.06, type: "triangle" },
  ],
  open: [{ from: 300, to: 560, length: 0.09, gain: 0.05 }],
  close: [{ from: 480, to: 260, length: 0.08, gain: 0.045 }],
  success: [
    { from: 660, length: 0.07, gain: 0.05 },
    { from: 990, length: 0.12, gain: 0.05, delay: 0.07 },
  ],
  pop: [
    { from: 320, to: 860, length: 0.07, gain: 0.08 },
    { from: 1320, length: 0.1, gain: 0.025, delay: 0.05 },
  ],
  lift: [{ noise: 1800, to: 3600, q: 0.8, length: 0.07, gain: 0.07 }],
  drop: [
    { noise: 900, q: 0.8, length: 0.04, gain: 0.14 },
    { from: 180, to: 110, length: 0.06, gain: 0.08 },
  ],
  whoosh: [{ noise: 500, to: 2200, q: 0.9, length: 0.28, gain: 0.09 }],
} satisfies Record<string, (Tone | Noise)[]>

export type Sound = keyof typeof sounds

const KEY = "sound"
const SCALE = [0, 2, 4, 7, 9]
const STALE = 150
const HOVER_GAP = 45

const initial = () => {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored) return stored === "on"
  } catch {}
  return !matchMedia("(prefers-reduced-motion: reduce)").matches
}

let enabled = initial()
let context: AudioContext | undefined
let noiseBuffer: AudioBuffer | undefined
let hoveredAt = 0

const unlock = () => {
  if (!enabled) return
  try {
    context ??= new AudioContext({ latencyHint: "interactive" })
    if (context.state !== "running") context.resume().catch(() => {})
  } catch {}
}

const getNoise = (ctx: AudioContext) => {
  if (noiseBuffer) return noiseBuffer
  noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noiseBuffer
}

const render = (ctx: AudioContext, layer: Tone | Noise, pitch: number) => {
  const start = ctx.currentTime + (layer.delay ?? 0)
  const end = start + layer.length
  const volume = ctx.createGain()
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(layer.gain, start + Math.min(0.004, layer.length / 4))
  volume.gain.exponentialRampToValueAtTime(0.0001, end)
  volume.connect(ctx.destination)

  let source: AudioScheduledSourceNode
  if ("noise" in layer) {
    const burst = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    burst.buffer = getNoise(ctx)
    filter.type = "bandpass"
    filter.Q.value = layer.q ?? 1
    filter.frequency.setValueAtTime(layer.noise, start)
    if (layer.to) filter.frequency.exponentialRampToValueAtTime(layer.to, end)
    burst.connect(filter).connect(volume)
    source = burst
  } else {
    const oscillator = ctx.createOscillator()
    oscillator.type = layer.type ?? "sine"
    oscillator.frequency.setValueAtTime(layer.from * pitch, start)
    if (layer.to) oscillator.frequency.exponentialRampToValueAtTime(layer.to * pitch, end)
    oscillator.connect(volume)
    source = oscillator
  }
  source.onended = () => volume.disconnect()
  source.start(start)
  source.stop(end + 0.01)
}

export const play = (name: Sound, note = 0) => {
  const ctx = context
  if (!enabled || !ctx) return
  const semitones = Math.floor(note / SCALE.length) * 12 + SCALE[note % SCALE.length]
  const run = () => sounds[name].forEach((layer) => render(ctx, layer, 2 ** (semitones / 12)))

  if (ctx.state === "running") return run()
  const asked = performance.now()
  ctx
    .resume()
    .then(() => {
      if (enabled && performance.now() - asked < STALE) run()
    })
    .catch(() => {})
}

export const soundEnabled = () => enabled

export const setSoundEnabled = (value: boolean) => {
  enabled = value
  try {
    localStorage.setItem(KEY, value ? "on" : "off")
  } catch {}
  unlock()
}

for (const type of ["pointerdown", "pointerup", "keydown"]) {
  document.addEventListener(type, unlock, { capture: true, passive: true })
}

document.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "mouse" || event.buttons || !(event.target instanceof Element)) return
  const element = event.target.closest<HTMLElement>("[data-sound-note]")
  if (!element || element.contains(event.relatedTarget as Node | null)) return
  const now = performance.now()
  if (now - hoveredAt < HOVER_GAP) return
  hoveredAt = now
  unlock()
  play("note", Number(element.dataset.soundNote) % 8)
})
