export const clamp = (x, low, high) => Math.min(high, Math.max(low, x))

export function aircraft() {
  return {
    x: 0, y: 0, z: 0, speed: 0, started: false, climb: 0,
    heading: 0, pitch: 0, bank: 0, rollRate: 0, pitchRate: 0, yawRate: 0,
    airborne: false, stalled: false
  }
}

// Metres, seconds and radians. North is -Z; positive heading turns right.
export function step(p, input, dt, ground) {
  const damp = (from, to, rate) => from + (to - from) * (1 - Math.exp(-rate * dt))
  if (!p.started) {
    if (!input.roll && !input.pitch && !input.yaw) return
    p.started = true
  }
  const drag = 0.00115 * p.speed ** 2 + (p.airborne ? 0.5 : 1.6)
  p.speed = clamp(p.speed + dt * (9 - drag - 9.81 * Math.sin(p.pitch)), 0, 108)

  const authority = clamp(p.speed / 30, 0, 1)
  const lift = clamp((p.speed - 14) / 17, 0, 1)
  p.stalled = p.airborne && p.speed < 26
  p.rollRate = damp(p.rollRate, input.roll * authority * 1.55, 5)
  const clearance = p.y - ground(p.x, p.z)
  const limit = clamp(clearance / 6, 0, 1) * 1.25
  p.bank = clamp(p.bank + (p.rollRate - p.bank * 0.85) * dt, -limit, limit)
  p.pitchRate = damp(p.pitchRate, input.pitch * authority * 0.76, 5)
  const trim = 0.085 * lift * clamp((60 - p.y) / 20, 0, 1)
  const target = trim - (p.airborne ? 0.52 * (1 - lift) : 0)
  p.pitch = clamp(p.pitch + dt * (p.pitchRate + (target - p.pitch) * 0.85),
    p.airborne ? -0.85 : 0, p.airborne ? 0.85 : 0.14)
  const turn = 9.81 * Math.tan(p.bank) / Math.max(25, p.speed)
  p.yawRate = damp(p.yawRate, turn + input.yaw * 0.5 * clamp(p.speed / 6, 0, 1), 4)
  p.heading += p.yawRate * dt

  // Trimmed lift balances gravity in level flight; bank reduces its vertical component.
  const vertical = p.speed * Math.sin(p.pitch)
  p.climb += dt * ((vertical - p.climb) * 1.6 + 9.81 * (lift * Math.cos(p.bank) - 1))
  const distance = p.speed * Math.cos(p.pitch) * dt
  p.x += distance * Math.sin(p.heading)
  p.z -= distance * Math.cos(p.heading)
  const floor = ground(p.x, p.z)
  p.y += p.climb * dt
  if (p.y <= floor || (!p.airborne && p.speed < 31)) {
    p.y = floor
    p.climb = 0
    p.airborne = p.stalled = false
  } else {
    p.airborne = true
  }
}
