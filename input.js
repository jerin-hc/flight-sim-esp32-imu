import { clamp } from './flight.js'

export function curve(value) {
  const v = clamp((Math.abs(value) - 0.04) / 0.96, 0, 1)
  return Math.sign(value) * (0.35 * v + 0.65 * v ** 3)
}

export function controls(action) {
  const keys = new Set()
  const commands = ['KeyR', 'KeyC', 'KeyM', 'KeyP', 'KeyX', 'KeyY', 'KeyF']
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code.startsWith('Arrow')) {
      e.preventDefault()
      if (!e.repeat) action('start')
    }
    keys.add(e.code)
    if (!e.repeat && commands.includes(e.code)) action(e.code.slice(3).toLowerCase())
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())
  const axis = (positive, negative) => Number(keys.has(positive)) - Number(keys.has(negative))
  return (invertX, invertY) => {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(g => g && g.axes.length >= 2)
    return {
      connected: !!pad,
      roll: axis('ArrowRight', 'ArrowLeft') || curve(pad?.axes[0] ?? 0) * (invertX ? -1 : 1),
      pitch: axis('ArrowDown', 'ArrowUp') || curve(pad?.axes[1] ?? 0) * (invertY ? -1 : 1),
      yaw: axis('KeyE', 'KeyQ')
    }
  }
}
