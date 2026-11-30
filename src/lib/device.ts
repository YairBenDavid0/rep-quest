let vibrateOn = true
export function setVibrateEnabled(v: boolean) {
  vibrateOn = v
}
export function buzz(pattern: number | number[]) {
  if (vibrateOn) navigator.vibrate?.(pattern)
}

type Sentinel = { release: () => Promise<void> }
let lock: Sentinel | null = null

/** Keep the screen awake during a workout (re-acquired when tab becomes visible). */
export async function keepAwake(on: boolean) {
  const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock
  if (!wl) return
  try {
    if (on && !lock) lock = await wl.request('screen')
    if (!on && lock) {
      await lock.release()
      lock = null
    }
  } catch {
    lock = null
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && lock) {
    lock = null
    keepAwake(true)
  }
})
