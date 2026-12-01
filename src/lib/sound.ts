/** Small synthesized cues (no audio files): short sine/triangle tones. */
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

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  const t = ctx.currentTime + start
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

function play(notes: [number, number, number, OscillatorType?][]) {
  if (!enabled) return
  unlockAudio()
  for (const [f, s, d, t] of notes) tone(f, s, d, t)
}

export const sfx = {
  tap: () => play([[1200, 0, 0.03, 'triangle']]),
  setDone: () => play([[660, 0, 0.09], [990, 0.08, 0.14]]),
  countdown: () => play([[880, 0, 0.12]]),
  go: () => play([[1320, 0, 0.35]]),
  tempoDown: () => play([[440, 0, 0.06, 'triangle']]),
  tempoUp: () => play([[880, 0, 0.07, 'triangle']]),
  record: () => play([[660, 0, 0.12], [880, 0.12, 0.12], [1320, 0.24, 0.4]]),
}
