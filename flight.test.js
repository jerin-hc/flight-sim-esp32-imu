import test from 'node:test'
import assert from 'node:assert/strict'
import { aircraft, step } from './flight.js'
import { curve } from './input.js'

function fly(p, seconds, axes = {}) {
  const input = { roll: 0, pitch: 0, yaw: 0, ...axes }
  for (let i = 0; i < seconds * 120; i++) step(p, input, 1 / 120, () => 0)
}

test('stick rejects tremor and preserves full deflection in both directions', () => {
  for (const sign of [-1, 1]) {
    assert.ok(curve(sign * 0.04) === 0)
    assert.ok(Math.abs(curve(sign * 0.5)) < 0.5)
    assert.equal(curve(sign), sign)
  }
})

test('waits for a tilt then takes off and climbs through the first gate automatically', () => {
  const p = aircraft()
  fly(p, 5)
  assert.equal(p.z, 0)
  fly(p, 0.1, {roll: 0.5})
  fly(p, 3)
  assert.ok(p.z < 0 && p.y === 0)
  fly(p, 9)
  assert.ok(p.z < -450 && p.y > 10 && p.y < 40 && p.airborne)
  fly(p, 1, {roll: 1})
  assert.ok(p.heading > 0 && p.x > 0)
  fly(p, 6)
  assert.ok(Math.abs(p.bank) < 0.02)
})

test('low speed drops nose and automatic thrust recovers flight', () => {
  const p = { ...aircraft(), started: true, airborne: true, speed: 14, y: 50 }
  fly(p, 1)
  assert.ok(p.stalled && p.pitch < 0 && p.climb < 0)
  fly(p, 8)
  assert.ok(!p.stalled && p.climb > 0 && p.airborne)
  fly(p, 4, {pitch: -1})
  assert.equal(p.y, 0)
  assert.equal(p.airborne, false)
})
