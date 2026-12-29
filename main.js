import * as T from 'three'
import { aircraft, step } from './flight.js'
import { controls } from './input.js'
import { airplane, ground, world } from './scene.js'

const $ = id => document.getElementById(id)
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true })
const camera = new T.PerspectiveCamera(58, 1, 0.08, 8000)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
const { scene, sky, shadow, gates } = world()
const { body, prop } = airplane()
scene.add(body)
let plane = aircraft()
let cockpit = false, paused = false, invertX = true, invertY = true
let score = 0, passed = 0, cameraBank = 0, audio
const outsideValley = () => Math.max(Math.abs(plane.x), Math.abs(plane.z)) >= 6000

function createSound() {
  const ctx = new AudioContext()
  const engine = ctx.createOscillator()
  const gain = ctx.createGain()
  engine.type = 'triangle'
  engine.connect(gain).connect(ctx.destination)
  engine.start()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true
  const wind = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = 950
  noise.connect(filter).connect(wind).connect(ctx.destination)
  noise.start()
  gain.gain.value = wind.gain.value = 0
  return { ctx, engine, gain, wind, enabled: false }
}

let fullscreenErrorUntil = 0
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (error) {
    console.error('Fullscreen unavailable:', error)
    fullscreenErrorUntil = performance.now() + 5000
  }
}
document.addEventListener('fullscreenchange', () => {
  fullscreenErrorUntil = 0
  const label = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
  $('f').title = `${label} (F)`
  $('f').setAttribute('aria-label', label)
  resize()
})

function action(key) {
  switch (key) {
    case 'f': return toggleFullscreen()
    case 'start':
      if (!paused) plane.started = true
      return
    case 'r':
      plane = aircraft()
      score = passed = cameraBank = 0
      gates.forEach(g => g.visible = true)
      paused = false
      break
    case 'p': if (!outsideValley()) paused = !paused; break
    case 'c': cockpit = !cockpit; break
    case 'x': invertX = !invertX; break
    case 'y': invertY = !invertY; break
    case 'm':
      audio ??= createSound()
      audio.enabled = !audio.enabled
      if (audio.enabled) audio.ctx.resume()
      break
  }
  $('p').textContent = paused ? 'Resume' : 'Pause'
  $('p').disabled = outsideValley()
  $('c').textContent = cockpit ? 'Cockpit' : 'Chase'
  $('m').textContent = audio?.enabled ? 'Sound on' : 'Sound off'
  $('x').textContent = invertX ? 'X inverted' : 'X normal'
  $('y').textContent = invertY ? 'Y inverted' : 'Y normal'
}
document.querySelectorAll('button').forEach(button => button.onclick = () => action(button.id))
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused) action('p')
})
const readInput = controls(action)
const ticks = Array.from({ length: 17 }, () => $('tape').appendChild(document.createElement('span')))
const round = Math.round
function hud(input) {
  const degrees = (T.MathUtils.radToDeg(plane.heading) % 360 + 360) % 360
  $('heading').textContent = String(round(degrees) % 360).padStart(3, '0') + '\u00b0'
  ticks.forEach((tick, i) => {
    const mark = (Math.floor(degrees / 10) + i - 8) * 10
    const angle = (mark + 360) % 360
    tick.style.left = `calc(50% + ${(mark - degrees) * 4}px)`
    tick.textContent = ['N', 'E', 'S', 'W'][angle / 90] ?? angle
  })
  $('speed').textContent = round(plane.speed * 1.94384)
  $('alt').textContent = round(plane.y * 3.28084)
  $('bank').style.transform = `rotate(${plane.bank}rad)`
  $('horizon').style.transform = `translateY(${plane.pitch * 100}px)`
  $('source').textContent = input.connected ? 'Gamepad' : 'Keyboard'
  $('dot').style.left = `${50 + input.roll * 46}%`
  $('dot').style.top = `${50 + input.pitch * 46}%`
  $('score').textContent = `${score} / ${gates.length}`
  $('message').textContent = performance.now() < fullscreenErrorUntil
    ? 'Fullscreen unavailable. Open the simulator in a standalone browser.'
    : outsideValley() ? 'Valley boundary - R to reset'
    : paused ? 'Paused - P to resume' : plane.stalled ? 'STALL - lower the nose'
    : passed === gates.length ? `Run complete: ${score}/${passed} - R to retry`
    : !plane.started ? 'Tilt the stick or press an arrow key to take off' : ''
}

const offset = new T.Vector3()
function render(dt) {
  body.position.set(plane.x, plane.y + 1.84, plane.z)
  body.rotation.set(plane.pitch, -plane.heading, -plane.bank, 'YXZ')
  prop.visible = !cockpit
  prop.rotation.z += dt * (3 + plane.speed * 1.15)
  shadow.position.set(plane.x, ground(plane.x, plane.z) + 0.09, plane.z)
  shadow.rotation.order = 'YXZ'
  shadow.rotation.y = -plane.heading
  shadow.material.opacity = 0.42 * Math.exp(-plane.y / 15)
  cameraBank += (plane.bank - cameraBank) * (1 - Math.exp(-4 * dt))
  if (cockpit) {
    offset.set(0, 1.32, -1.55).applyQuaternion(body.quaternion)
    camera.rotation.copy(body.rotation)
    camera.rotation.x -= 0.09
  } else {
    const distance = Math.max(16, 13 / camera.aspect)
    offset.set(0, distance * 0.26, distance)
    offset.applyEuler(new T.Euler(plane.pitch * 0.65, -plane.heading, 0, 'YXZ'))
    camera.rotation.set(plane.pitch * 0.65 - 0.115, -plane.heading, -cameraBank * 0.42, 'YXZ')
  }
  camera.position.copy(body.position).add(offset)
  camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 1)
  sky.position.copy(camera.position)
  renderer.render(scene, camera)
}

let previous = performance.now()
function frame(now) {
  const dt = paused ? 0 : Math.min(0.1, (now - previous) / 1000)
  previous = now
  const input = readInput(invertX, invertY)
  for (let remaining = dt; remaining > 0; remaining -= 1 / 120) {
    step(plane, input, Math.min(remaining, 1 / 120), ground)
    if (outsideValley()) {
      paused = true
      $('p').disabled = true
      break
    }
    const gate = gates[passed]
    if (gate && plane.z <= gate.position.z) {
      if (Math.hypot(plane.x - gate.position.x, plane.y + 1.84 - gate.position.y) < 21) score++
      passed++
      gate.visible = false
    }
  }
  if (audio) {
    const { ctx, engine, wind, gain, enabled } = audio
    const volume = enabled && !paused ? 1 : 0
    engine.frequency.setTargetAtTime(38 + plane.speed * 1.15, ctx.currentTime, 0.1)
    gain.gain.setTargetAtTime(volume * (0.04 + 0.0013 * plane.speed), ctx.currentTime, 0.05)
    wind.gain.setTargetAtTime(volume * 0.23 * (plane.speed / 100) ** 2, ctx.currentTime, 0.05)
  }
  hud(input)
  render(dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
