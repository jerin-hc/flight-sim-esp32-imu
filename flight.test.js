import test from 'node:test'
import assert from 'node:assert/strict'
import { aircraft, step } from './flight.js'
import { curve } from './input.js'

function fly(p, seconds, axes = {}) {
  const input = { roll: 0, pitch: 0, yaw: 0, power: 0, ...axes }
  for (let i = 0; i < seconds * 120; i++) step(p, input, 1 / 120, () => 0)
}

test('stick rejects tremor and preserves full deflection in both directions', () => {
  for (const sign of [-1, 1]) {
    assert.ok(curve(sign * 0.04) === 0)
    assert.ok(Math.abs(curve(sign * 0.5)) < 0.5)
    assert.equal(curve(sign), sign)
  }
})

test('full throttle rolls down runway and climbs through first gate', () => {
  const p = aircraft()
  fly(p, 4, {power: 1})
  assert.ok(p.z < 0 && p.y === 0)
  fly(p, 9.5)
  assert.ok(p.z < -450 && p.y > 10 && p.y < 40 && p.airborne)
  fly(p, 1, {roll: 1})
  assert.ok(p.heading > 0 && p.x > 0)
  fly(p, 6)
  assert.ok(Math.abs(p.bank) < 0.02)
})

test('low speed drops nose, power recovers flight, and idle allows landing', () => {
  const p = { ...aircraft(), airborne: true, speed: 18, y: 100 }
  fly(p, 1)
  assert.ok(p.stalled && p.pitch < 0 && p.climb < 0)
  fly(p, 8, {power: 1})
  assert.ok(!p.stalled && p.climb > 0 && p.airborne)
  fly(p, 70, {power: -1})
  assert.equal(p.y, 0)
  assert.equal(p.speed, 0)
  assert.equal(p.airborne, false)
})
