/** Tiny chiptune synth: square/triangle blips, no audio files. */
let ctx: AudioContext | null = null
let enabled = true

export function setSoundEnabled(v: boolean) {
  enabled = v
}

/** Must be called from a user gesture once, so mobile browsers allow audio. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AC) ctx = new AC()
  }
  if (ctx?.state === 'suspended') ctx.resume()
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.08) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, ctx.currentTime + start)
  g.gain.setValueAtTime(vol, ctx.currentTime + start)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur)
  o.connect(g).connect(ctx.destination)
  o.start(ctx.currentTime + start)
  o.stop(ctx.currentTime + start + dur + 0.02)
}

function play(notes: [number, number, number, OscillatorType?][]) {
  if (!enabled) return
  unlockAudio()
  for (const [f, s, d, t] of notes) tone(f, s, d, t)
}

export const sfx = {
  tap: () => play([[880, 0, 0.04]]),
  tick: () => play([[1320, 0, 0.03, 'triangle']]),
  setDone: () => play([[523, 0, 0.07], [784, 0.07, 0.1]]),
  countdown: () => play([[660, 0, 0.08]]),
  go: () => play([[988, 0, 0.12], [1319, 0.12, 0.25]]),
  tempoDown: () => play([[330, 0, 0.05, 'triangle']]),
  tempoUp: () => play([[990, 0, 0.06, 'triangle']]),
  hit: () => play([[196, 0, 0.06], [147, 0.06, 0.12]]),
  pr: () => play([[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.08], [1047, 0.24, 0.3]]),
  levelUp: () => play([[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [784, 0.3, 0.1], [1047, 0.4, 0.4]]),
  victory: () => play([[523, 0, 0.12], [523, 0.14, 0.12], [523, 0.28, 0.12], [698, 0.42, 0.5], [880, 0.95, 0.6]]),
}
