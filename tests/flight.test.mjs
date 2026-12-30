// Run from the project directory with node --test tests/flight.test.mjs.
// Vite loads the same TypeScript that runs in the browser. No server listens
// on a port. The real coast and island colliders run without a GPU.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  appType: 'custom',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true, include: []},
})
async function loadModules() {
  try {
    return await Promise.all([
      'flight/world', 'flight/route', 'flight/journey', 'flight/engine',
      'zones/tide', 'zones/island',
    ].map(name => server.ssrLoadModule('/src/' + name + '.ts')))
  } finally {
    await server.close()
  }
}
const [world, route, sim, {Engine}, {createTide}, {createIsland}] = await loadModules()
const {V, D, center, roof, shell, gateAt, gate, tide, isle, city, horizon,
  altitude, initial, meteor, defaults, when, places, north, up, right} = world
const {guideAt} = route
const {Journey, stationary, savedKey, safeStorage, persist} = sim
const stage = {beach: createTide(true), island: createIsland(true)}
const memory = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value)},
})

const fps = 60
const dt = 1 / fps
test('a sanctuary encountered off the main path slows flight and resolves in local coordinates', () => {
  const frame=world.place(-32650,985)
  let contacts=0
  const body={resolve(p){contacts++;p.y=Math.max(1.75,p.y)}}
  const g=new Journey({...stage,terrain:{frame,body}}, {...defaults})
  g.free()
  g.cam=world.fromFrame(frame,[0,3,0],[0,3,-1])
  for(let i=0;i<120;i++)g.tick(dt,{...stationary,rise:-1})
  assert.ok(contacts>=120)
  assert.ok(g.speed<6)
  near(frame.toLocal(g.cam.p).y,1.75)
})
function near(x, y, tolerance = 1e-6, context = '') {
  assert.ok(Math.abs(x - y) <= tolerance, context + ' expected ' + y + ', got ' + x)
}
function checkPose(cam) {
  assert.ok(cam.p.toArray().every(Number.isFinite))
  near(cam.q.length(), 1)
  assert.ok(cam.fov >= 24 && cam.fov <= 91)
  assert.ok(altitude(cam.p) >= .23999 && altitude(cam.p) <= 420000.001)
}
function journey(prefs = {}) {
  const g = new Journey(stage, {...defaults, ...prefs})
  g.cues = []
  g.sfx = cue => g.cues.push(cue)
  return g
}
function count(g, cue) { return g.cues.filter(name => name === cue).length }
function tick(g, seconds, input = {}, hz = fps) {
  const controls = {...stationary, ...input}
  for (let i = 0; i < Math.round(seconds * hz); i++) g.tick(1 / hz, controls)
}
function until(g, finished, maxSeconds, input = {}) {
  const controls = {...stationary, ...input}
  let frames = 0
  while (!finished(g) && frames < Math.ceil(maxSeconds * fps)) {
    g.tick(dt, controls)
    frames++
  }
  assert.ok(finished(g), 'timed out at chapter ' + g.chapter + ', story ' + g.story)
  return frames
}
function roundTrip(g) {
  assert.equal(g.save(), true)
  const saved = safeStorage(savedKey)
  const fresh = journey(g.cfg)
  assert.equal(fresh.restore(saved), true)
  return fresh
}
function atSwitch() {
  const g = journey()
  g.jump(6)
  until(g, j => j.waiting, 4.1)
  return g
}
function belowGate(offset = 1) {
  const g = journey()
  g.free()
  g.cam.p.copy(gate.toWorld(0, -offset, 0))
  g.cam.q.copy(gate.rot)
  return g
}

test('local reference frames round-trip from centimetres to the far side of the shell', () => {
  for (const n of [up, up.clone().negate(), right, north, new V(-3, 2, 4).normalize()]) {
    const contact = center.clone().addScaledVector(n, shell)
    const f = gateAt(contact)
    near(f.origin.distanceTo(contact), 0)
    near(f.up.distanceTo(n), 0)
    near(altitude(f.origin), roof)
  }
  for (const frame of [gate, tide, isle, city, horizon]) {
    const tiny = new V(.001, -.013, .025)
    near(frame.toLocal(frame.toWorld(...tiny.toArray())).distanceTo(tiny), 0, 1e-8)
    near(frame.dir(1, 0, 0).dot(frame.up), 0)
  }
  const distance = horizon.origin.distanceTo(center)
  const fraction = r => Math.tan(Math.asin(r / distance)) / Math.tan(25 * D)
  near(fraction(world.R), .69, .01)
  near(fraction(shell), .77, .01)
})

test('the two star projections stay on the shell and share a stationary bend', () => {
  const bend = gate.origin.clone().normalize()
  const vertical = right.clone().cross(bend).normalize()
  for (const choice of [1, -1]) {
    const d = 7.4
    for (let i = 0; i <= (d + 6) * fps; i++) {
      const t = i * dt
      const p = meteor(d, choice, t)
      near(altitude(p), roof)
      if (t >= 4 && t <= d + 4) near(p.distanceTo(gate.origin), 0)
    }
    const a = meteor(d, choice, 0).normalize()
    const b = meteor(d, choice, d + 6).normalize()
    near(a.angleTo(bend) / D, 10, 1e-5)
    near(b.angleTo(bend) / D, 5)
    near(Math.atan2(b.dot(vertical), b.dot(right)) / D, choice > 0 ? 0 : -60)
  }
})

for (const choice of [1, -1]) {
  const end = choice === 1 ? 'flower' : 'bell'
  const cue = choice === 1 ? 'light' : 'chime'
  test(end + ' route clears the actual island and tide colliders at 60 Hz', () => {
    const crossings = []
    let previous = initial()
    for (let i = 0; i <= when.end * fps; i++) {
      const t = i * dt
      const cam = guideAt(t, choice)
      checkPose(cam)
      assert.ok(cam.q.angleTo(previous.q) < 45 * D * dt, 'camera angle jump at ' + t)
      assert.ok(previous.p.distanceTo(cam.p) < 9200 * dt, 'position jump at ' + t)
      if ((altitude(previous.p) - roof) * (altitude(cam.p) - roof) < 0) {
        crossings.push(t)
        const p = gate.toLocal(cam.p)
        assert.ok(Math.abs(p.x) / 9.8 + (p.z / 46) ** 2 < 1)
      }
      if (cam.p.length() < 2200) {
        const p = cam.p.clone()
        stage.beach.resolve(p)
        near(p.distanceTo(cam.p), 0, 1e-5, 'coast at ' + t)
      }
      if (cam.p.distanceTo(isle.origin) < 800) {
        const p = isle.toLocal(cam.p), q = p.clone()
        stage.island.resolve(q)
        near(p.distanceTo(q), 0, 1e-5, 'island at ' + t)
      }
      previous = cam
    }
    assert.equal(crossings.length, 2)
    near(crossings[0], when.cross, dt + 1e-6)
    near(crossings[1], when.gateIn, dt + 1e-6)
    near(previous.p.distanceTo(initial().p), 0)
    near(previous.q.angleTo(initial().q), 0)
  })

  test(end + ' full journey from launch to title, with one dispatch and two crossings', () => {
    const g = journey()
    g.begin()
    const chapters = new Set([g.chapter])
    let previousNight = 0
    const record = () => {
      g.tick(dt, stationary)
      chapters.add(g.chapter)
      assert.ok(g.night >= previousNight)
      previousNight = g.night
    }
    for (let i = 0; i < 450 * fps && !g.waiting; i++) record()
    assert.ok(g.waiting)
    assert.ok(g.trail.length > 100)
    assert.ok(g.trail.at(-1).distanceTo(gate.origin) < 12)
    const trailLength = g.trail.length
    tick(g, 7.4)
    g.snap(choice)
    g.act()
    assert.equal(g.choice, choice)
    assert.equal(g.history.length, 1)
    for (let i = 0; i < 200 * fps && !g.arrived; i++) record()
    assert.ok(g.arrived && g.atSea && g.readingNow)
    assert.equal(g.view.starChoice, choice)
    assert.equal(g.trail.length, trailLength)
    assert.deepEqual([...chapters], places.map((_, i) => i))
    assert.equal(count(g, 'release'), 1)
    assert.equal(count(g, 'cross'), 2)
    assert.equal(count(g, 'approach'), 1)
    assert.equal(count(g, 'lock'), 1)
    assert.equal(count(g, cue), 1)
    assert.equal(count(g, choice === 1 ? 'chime' : 'light'), 0)
    assert.equal(count(g, 'title'), 0)
    until(g, j => !j.readingNow, 14)
    assert.equal(count(g, 'title'), 1)
    assert.equal(count(g, cue), 1)
    near(g.cam.p.distanceTo(initial().p), 0)
    near(g.cam.q.angleTo(initial().q), 0)
    assert.equal(g.night, 1)
  })

  for (const seconds of [1.8, 7.4, 30]) {
    test(end + ' replay of ' + seconds + ' seconds is within one frame including reload and photo', () => {
      let g = atSwitch()
      tick(g, seconds / 2)
      g.startDrag()
      g.rotate(choice * 30)
      g.grabEnd(false)
      const before = [g.clock, g.story, g.wait, g.targetAngle]
      g.photograph(true)
      tick(g, 30, {ahead: 1, turn: 1, rise: -1, boost: true})
      g.photograph(false)
      assert.deepEqual([g.clock, g.story, g.wait, g.targetAngle], before)
      g = roundTrip(g)
      assert.deepEqual([g.clock, g.story, g.wait, g.targetAngle], before)
      assert.equal(g.choice, 0)
      tick(g, seconds / 2)
      g.lock()
      g = roundTrip(g)
      assert.equal(g.choice, choice)
      assert.equal(g.history.length, 1)
      assert.equal(g.history[0].wait, g.wait)
      g.jump(7)
      assert.equal(g.view.starChoice, choice)
      assert.equal(g.view.delay, g.wait)
      tick(g, 4.25)
      assert.ok(g.readingNow)
      const resumed = roundTrip(g)
      assert.equal(resumed.reading, g.reading)
      const frames = 4.25 * fps + until(resumed, j => !j.readingNow, seconds + 3)
      near(frames, (seconds + 6) * fps, 1, 'replay frame count')
      assert.equal(count(resumed, 'title'), 1)
      assert.equal(count(resumed, cue), 0)
    })
  }

  test(end + ' dispatch completes once after manual takeover and a reload', () => {
    let g = atSwitch()
    g.lock(choice)
    tick(g, .2)
    tick(g, .2, {ahead: 1})
    assert.equal(g.guided, false)
    g = roundTrip(g)
    tick(g, 18)
    near(g.view.travel, 1)
    assert.equal(count(g, cue), 1)
    assert.equal(g.history.length, 1)
    const done = roundTrip(g)
    tick(done, 5)
    near(done.view.travel, 1)
    assert.equal(count(done, cue), 0)
    assert.equal(done.history.length, 1)
  })

  test(end + ' cart remains at the axle until 445.25 and reaches its station at 460.4', () => {
    const g = atSwitch()
    g.lock(choice)
    tick(g, 2.25)
    near(g.story, 445.25)
    near(g.view.travel, 0)
    tick(g, 7.5)
    assert.ok(g.view.travel > .48 && g.view.travel < .51)
    assert.equal(count(g, cue), 0)
    tick(g, 7.65)
    near(g.story, 460.4)
    near(g.view.travel, 1)
    assert.equal(count(g, cue), 1)
  })
}

test('inbound lamp survives reload, partial rotation, cancellation and leaving the bridge', () => {
  let g = journey()
  g.jump(6)
  tick(g, 2)
  near(g.view.travel, -.5)
  g = roundTrip(g)
  near(g.view.travel, -.5)
  until(g, j => j.waiting, 2.1)
  g.startDrag()
  g.rotate(18)
  g.grabEnd()
  assert.equal(g.targetAngle, 18)
  assert.equal(g.choice, 0)
  g.snap(1)
  g.grabEnd(false)
  tick(g, 4, {rise: 1})
  assert.equal(g.waiting, false)
  const wait = g.wait
  tick(g, 5)
  near(g.wait, wait)
  assert.equal(g.choice, 0)
  assert.equal(g.history.length, 0)
  g.toggleGuide()
  until(g, j => j.waiting, 20)
  g.snap(-1)
  g.lock()
  g.lock(1)
  assert.equal(g.choice, -1)
  assert.equal(count(g, 'lock'), 1)
})

test('long replay can skip to the last second before departure', () => {
  const g = journey()
  g.history = [{way: -1, wait: 30}]
  g.jump(7)
  tick(g, 8)
  assert.ok(g.replaySkip)
  g.act()
  near(g.reading, 33)
  assert.equal(g.replaySkip, false)
  tick(g, 3.1)
  assert.equal(g.readingNow, false)
  assert.equal(count(g, 'title'), 1)
  assert.equal(count(g, 'chime'), 0)
})

test('F rejoins the same route on both sides of the shell, including the descent', () => {
  const wrong = []
  for (const t of [50, 140, 230, 243, 248, 323, 410, 445, 467, 500, 521, 534, 537, 575, 610]) {
    const g = journey()
    g.choice = t > when.wait ? -1 : 0
    g.cam = guideAt(t, g.choice)
    g.story = t
    g.open = Number(t > when.open)
    g.free()
    g.toggleGuide()
    until(g, j => !j.navigating, 7)
    assert.ok(g.guided)
    if (Math.abs(g.story - t) > 1) wrong.push([t, g.story])
  }
  assert.deepEqual(wrong, [])
})

test('manual movement takes control and the instrument can be left without trapping movement', () => {
  const g = journey()
  g.jump(5)
  g.inspect()
  until(g, j => j.cityView, 4)
  const before = g.cam.p.clone()
  tick(g, .3, {ahead: 1})
  assert.equal(g.guided, false)
  assert.equal(g.cityView, false)
  assert.ok(g.cam.p.distanceTo(before) > .01)
})

test('hover, tangential flight and backing off do not release a closed gate', () => {
  const hover = belowGate(.36)
  tick(hover, 2)
  assert.equal(hover.open, 0)
  const skim = belowGate(.32)
  tick(skim, 2, {strafe: 1, boost: true})
  assert.equal(skim.open, 0)
  assert.equal(count(skim, 'release'), 0)
  const abort = belowGate()
  tick(abort, .32, {rise: 1})
  tick(abort, 1.5, {rise: -1})
  assert.equal(abort.open, 0)
  near(abort.pressure, 0)
})

for (const boost of [true, false]) {
  test((boost ? 'fast' : 'slow') + ' impact, ten immediate reversals and one release sound', () => {
    const g = belowGate()
    until(g, j => j.height >= roof + .7, 3, {rise: 1, boost})
    for (let k = 0; k < 10; k++) {
      const side = k % 2 === 0 ? -1 : 1
      until(g, j => (j.height - roof) * side >= .7, 2, {rise: side, boost: true})
      checkPose(g.cam)
    }
    assert.equal(count(g, 'cross'), 11)
    assert.equal(count(g, 'release'), 1)
  })
}

test('a new shell opening works at either pole and at other longitudes after reload', () => {
  for (const n of [up, up.clone().negate(), right, new V(1, .7, -.5).normalize()]) {
    const g = journey()
    g.free()
    const landing = center.clone().addScaledVector(n, shell)
    g.cam.p.copy(landing).addScaledVector(n, -3)
    tick(g, dt)
    g.act()
    tick(g, 1.6)
    assert.equal(g.open, 1)
    near(g.gate.origin.distanceTo(landing), 0)
    const restored = roundTrip(g)
    near(restored.gate.origin.distanceTo(landing), 0)
    tick(restored, 1.3, {rise: 1})
    assert.ok(restored.height > roof)
    tick(restored, 2, {rise: -1})
    assert.ok(restored.height < roof)
    assert.equal(count(restored, 'release'), 0)
    assert.equal(count(restored, 'cross'), 2)
  }
})

test('F takes the nearest saved breach, including the far side, and returns without tunnelling', () => {
  for (const n of [up.clone().negate(), new V(-1, 2, -1.2).normalize()]) {
    let g = atSwitch()
    g.lock(-1)
    tick(g, 18)
    g.free()
    const f = gateAt(center.clone().addScaledVector(n, shell))
    g.cam.p.copy(f.toWorld(0, 4, 0))
    g.act()
    tick(g, 1.5)
    g = roundTrip(g)
    near(g.target.distanceTo(f.origin), 0)
    g.toggleGuide()
    let prev = g.cam.p.clone()
    for (let i = 0; i < 190 * fps && !g.arrived; i++) {
      g.tick(dt, stationary)
      checkPose(g.cam)
      assert.ok(prev.distanceTo(g.cam.p) < 9200 * dt)
      if (altitude(prev) >= roof && g.height < roof) {
        assert.ok(g.cam.p.distanceTo(f.origin) < 10)
      }
      prev.copy(g.cam.p)
    }
    assert.equal(g.arrived, true)
    assert.equal(g.view.starChoice, -1)
    assert.equal(count(g, 'cross'), 1)
    assert.equal(count(g, 'release'), 0)
    assert.equal(count(g, 'chime'), 0)
    // The earlier opening remains usable after switching the visible patch.
    g.cam.p.copy(gate.toWorld(0, -1, 0))
    tick(g, .7, {rise: 1})
    assert.ok(g.height > roof)
    assert.equal(count(g, 'release'), 0)
  }
})

test('a manual landing preserves camera position and starts the selected replay', () => {
  const g = atSwitch()
  g.lock(-1)
  tick(g, 20)
  g.free()
  const p = tide.toWorld(0, 11, -7)
  g.cam.p.copy(p)
  g.tick(dt, stationary)
  assert.ok(g.arrived && g.readingNow)
  assert.equal(g.view.starChoice, -1)
  near(g.cam.p.distanceTo(p), 0)
})

test('a moving cart continues across free flight, F rejoin and another save', () => {
  let g = atSwitch()
  g.lock(1)
  tick(g, 5)
  g.free()
  tick(g, .2, {rise: .2})
  g.toggleGuide()
  for (let i = 0; i < 8 * fps; i++) {
    const travel = g.view.travel
    g.tick(dt, stationary)
    assert.ok(g.view.travel > travel)
    if (i === 3 * fps) g = roundTrip(g)
  }
  assert.ok(g.guided)
  tick(g, 10)
  near(g.view.travel, 1)
  assert.equal(count(g, 'light'), 1)
})

test('ten alternating deliveries retain six recent trips and no stale timer or lock', () => {
  let g = journey()
  const expected = []
  for (let i = 0; i < 10; i++) {
    g.jump(6)
    assert.equal(g.choice, 0)
    near(g.wait, 0)
    const way = i % 2 ? 1 : -1
    const wait = (i + 1) / 10
    tick(g, 4 + wait)
    g.lock(way)
    g = roundTrip(g)
    tick(g, 18)
    expected.unshift({way, wait})
    assert.deepEqual(g.history, expected.slice(0, 6))
    g.jump(7)
    assert.equal(g.view.starChoice, way)
    near(g.view.delay, wait)
    tick(g, 6 + wait)
    assert.equal(count(g, 'title'), 1)
  }
})

test('the four-second inbound motion and recorded waiting time survive speed changes', () => {
  for (const hz of [60, 120, 144]) {
    for (const speed of [.25, 1, 2.5, 5]) {
      const g = journey({speed, calm: speed < 1})
      g.jump(6)
      const controls = {boost: speed >= 2}
      tick(g, 3.5, controls, hz)
      near(g.view.travel, -.125)
      assert.ok(!g.waiting)
      tick(g, .5, controls, hz)
      assert.ok(g.waiting)
      tick(g, 7.4, controls, hz)
      g.lock(speed >= 2 ? 1 : -1)
      near(g.wait, 7.4, 1 / hz)
      tick(g, 2.25, controls, hz)
      near(g.view.travel, 0)
    }
  }
})

test('mid-flight photo saves preserve the original pose and starting over clears the lens', () => {
  const g = journey()
  g.jump(4)
  g.pan(152, -57)
  g.zoom(-429)
  tick(g, .25)
  const before = sim.copyPose(g.cam)
  g.photograph(true)
  g.pan(-152, 57)
  tick(g, 2, {ahead: 1, turn: -1})
  assert.ok(before.p.distanceTo(g.cam.p) > 10)
  const restored = roundTrip(g)
  near(restored.cam.p.distanceTo(before.p), 0)
  near(restored.cam.q.angleTo(before.q), 0)
  near(restored.cam.fov, before.fov)
  restored.tick(dt, stationary)
  assert.ok(before.q.angleTo(restored.cam.q) < .01)
  g.begin()
  g.photograph(false)
  assert.equal(g.lens, false)
  near(g.cam.p.distanceTo(initial().p), 0)
})

test('free flight obeys height and speed caps, including a boosted approach to the ground', () => {
  const g = journey()
  g.free()
  g.cam.p.copy(center).addScaledVector(right, world.R + 419980)
  tick(g, 2, {rise: 1, boost: true})
  near(g.height, 420000, .001)
  assert.ok(g.speed <= 9200.001)
  g.cam.p.copy(center).addScaledVector(right, world.R + 200)
  tick(g, 4, {rise: -1, boost: true})
  near(g.height, .24, 1e-5)
  checkPose(g.cam)
  tick(g, 4)
  near(g.speed, 0)
})

test('corrupt saves are rejected and optional data cannot poison the pose', () => {
  const g = journey()
  g.save()
  const old = safeStorage(savedKey)
  for (const bad of [null, {}, {...old, version: -1}, {...old, cam: [0, 1]},
    {...old, cam: center.toArray()}, {...old, quat: [1, 2, NaN, 3]}]) {
    assert.equal(g.restore(bad), false)
  }
  assert.ok(g.restore({...old, guide: false, history: [null, {way: 2, wait: 4}, {way: 1, wait: -1}],
    quat: [0, 0, 0, 0], story: Infinity, fov: NaN, trail: [[0, Infinity, 1]], choice: 22}))
  checkPose(g.cam)
  assert.deepEqual(g.history, [])
  assert.deepEqual(g.trail, [])
  assert.equal(g.choice, 0)
  memory.set(savedKey, '{broken')
  assert.equal(safeStorage(savedKey), null)
  assert.equal(persist(savedKey, old), true)
})

// The real Engine binds its handlers during construction. Dispatch DOM-style
// events, poll a synthetic controller and drive the real animation loop with
// a virtual timestamp. Rendering and the browser's audio device stay offline.
function inputHarness(t, g = atSwitch()) {
  class Canvas extends EventTarget {
    getContext() { return null }
    setPointerCapture(id) { this.pointer = id }
    hasPointerCapture(id) { return this.pointer === id }
    releasePointerCapture() { delete this.pointer }
  }
  const win = new EventTarget()
  const doc = new EventTarget()
  const pads = []
  const canvas = new Canvas()
  const globals = {
    window: win, document: doc, navigator: {getGamepads: () => pads},
    innerWidth: 1440, innerHeight: 900, requestAnimationFrame: () => 1,
    cancelAnimationFrame() {}, HTMLButtonElement: class {}, HTMLInputElement: class {},
    HTMLSelectElement: class {},
  }
  const previous = new Map()
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, {configurable: true, value})
  }
  let engine
  t.after(() => {
    engine?.dispose()
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
  })
  const logError = console.error
  try {
    // Three reports the expected absence of a WebGL context in Node.
    console.error = (...args) => {
      if (!args.join(' ').includes('WebGL')) logError(...args)
    }
    engine = new Engine(canvas)
  } finally {
    console.error = logError
  }
  engine.error = ''
  engine.scene = {dispose() {}}
  engine.render = () => {}
  engine.game = g
  engine.running = true
  engine.resetTimer()
  const send = (target, name, data = {}) =>
    target.dispatchEvent(Object.assign(new Event(name, {cancelable: true}), data))
  const key = (code, down = true) => send(win, down ? 'keydown' : 'keyup', {code})
  const pointer = (event, x) =>
    send(canvas, event, {pointerId: 7, clientX: x, clientY: 440, button: 0})
  const frame = (seconds = dt) => engine.loop(engine.last + seconds * 1000)
  const connect = (buttons = 17) => {
    const pad = {connected: true, buttons: Array.from({length: buttons}, () => ({pressed: false})),
      axes: [0, 0, 0, 0]}
    pads.push(pad)
    return pad
  }
  return {engine, g, key, pointer, frame, connect, pads, win, doc, canvas, send}
}

test('keyboard selects either branch, cancelling on blur and pausing the simulation', t => {
  const {engine, g, key, frame, win, send} = inputHarness(t)
  key('Digit1')
  near(g.targetAngle, 30)
  const before = [g.clock, g.wait, g.angle]
  send(win, 'blur')
  assert.equal(engine.panel, 'pause')
  key('Enter')
  frame(30)
  assert.deepEqual([g.clock, g.wait, g.angle], before)
  assert.equal(g.choice, 0)
  key('Escape')
  assert.equal(engine.panel, null)
  key('Digit2')
  near(g.targetAngle, -30)
  key('KeyE')
  assert.equal(g.choice, -1)
  assert.equal(count(g, 'lock'), 1)
})

test('pointer cancellation releases capture without locking, deliberate drag commits', t => {
  const {g, pointer, canvas, frame} = inputHarness(t)
  pointer('pointerdown', 520)
  pointer('pointermove', 340)
  assert.ok(g.angleReady)
  pointer('pointercancel', 340)
  assert.equal(g.choice, 0)
  assert.equal(g.dragging, false)
  assert.equal(canvas.hasPointerCapture(7), false)
  frame(.45)
  pointer('pointerdown', 340)
  pointer('pointermove', 700)
  pointer('pointerup', 700)
  assert.equal(g.choice, -1)
  assert.equal(count(g, 'lock'), 1)
})

test('long drags engage a detent, tiny reverse steps disengage it, and either end locks', t => {
  const {engine, pointer} = inputHarness(t)
  for (const side of [-1, 1]) {
    const g = engine.game = atSwitch()
    pointer('pointerdown', 700)
    pointer('pointermove', 700 + side * 610)
    assert.equal(g.targetAngle, -side * 30)
    for (let i = 1; i <= 60; i++) pointer('pointermove', 700 + side * (610 - i))
    assert.ok(!g.angleReady)
    pointer('pointermove', 700 - side * 610)
    pointer('pointerup', 700 - side * 610)
    assert.equal(g.choice, side)
    assert.equal(count(g, 'lock'), 1)
  }
})

test('WASD breaks guidance and F reconnects without moving a paused camera', t => {
  const {g, key, frame, engine} = inputHarness(t, journey())
  key('KeyW')
  frame(.25)
  assert.equal(g.guided, false)
  assert.ok(g.speed > 0)
  key('KeyW', false)
  key('KeyF')
  assert.ok(g.navigating)
  key('KeyK')
  assert.equal(engine.panel, 'keys')
  const before = g.cam.p.clone()
  frame(20)
  near(before.distanceTo(g.cam.p), 0)
  key('Escape')
  for (let i = 0; i < 14; i++) frame(.25)
  assert.equal(g.guided, true)
  assert.equal(g.navigating, false)
})

test('controller can select and commit a branch in one frame', t => {
  const {g, connect, frame} = inputHarness(t)
  const pad = connect()
  pad.axes[0] = -1
  pad.buttons[0].pressed = true
  frame()
  assert.equal(g.choice, 1)
  pad.axes[0] = 0
  frame()
  assert.equal(count(g, 'lock'), 1)
})

test('a controller with missing buttons cannot leave a non-finite velocity after disconnect', t => {
  const {g, connect, pads, frame} = inputHarness(t, journey())
  g.free()
  const pad = connect(3)
  pad.axes = [0, -1]
  frame(.1)
  pads.length = 0
  frame()
  assert.ok(Number.isFinite(g.speed))
  assert.ok(g.speed > 0)
  checkPose(g.cam)
})

test('photo mode keeps gamepad movement separate from bridge choices and navigation', t => {
  const {g, key, frame, connect} = inputHarness(t)
  const pad = connect()
  const before = [g.clock, g.story, g.wait, g.targetAngle, g.guided]
  const point = g.cam.p.clone()
  key('KeyP')
  pad.axes[0] = 1
  pad.buttons[3].pressed = true
  frame(.3)
  assert.ok(g.lens)
  assert.deepEqual([g.clock, g.story, g.wait, g.targetAngle, g.guided], before)
  assert.ok(g.cam.p.distanceTo(point) > .01)
  key('Escape')
  near(g.cam.p.distanceTo(point), 0)
  assert.equal(g.lens, false)
})

function cameraHarness(t) {
  const h = inputHarness(t, journey())
  const {g, engine} = h
  engine.toast = () => {}
  engine.cfg = g.cfg
  const old = memory.get(sim.prefsKey)
  t.after(() => old === undefined ? memory.delete(sim.prefsKey) : memory.set(sim.prefsKey, old))
  g.free()
  h.frame()
  return h
}

test('mouse wheel and a two-finger pinch set follow distance without changing FOV', t => {
  const {engine, g, canvas, send} = cameraHarness(t)
  const fov = g.cam.fov
  send(canvas, 'wheel', {deltaY: 200})
  assert.ok(engine.cfg.distance > 1.1)
  const touch = (type, id, x) => send(canvas, type, {pointerId:id, pointerType:'touch', button:0, clientX:x, clientY:420})
  touch('pointerdown', 1, 550)
  touch('pointerdown', 2, 680)
  touch('pointermove', 2, 810)
  touch('pointerup', 1, 550)
  assert.ok(engine.cfg.distance < 1)
  near(engine.cfg.distance, safeStorage(sim.prefsKey).distance)
  near(g.cam.fov, fov)
})

test('X changes follow preference in flight and only toggles visibility in a portrait', t => {
  const {engine, key, frame, g} = cameraHarness(t)
  key('KeyX')
  for (let i=0;i<9;i++) frame(.14)
  assert.equal(g.cfg.follow, false)
  assert.equal(engine.chase.visible, false)
  key('KeyX')
  for (let i=0;i<9;i++) frame(.14)
  assert.equal(engine.chase.visible, true)
  const physical = g.cam.p.clone()
  key('KeyP')
  key('KeyR')
  assert.ok(engine.chase.portrait && engine.chase.front)
  assert.ok(g.cam.p.distanceTo(physical)>1.5)
  key('KeyX')
  assert.equal(engine.chase.visible, false)
  assert.equal(safeStorage(sim.prefsKey).follow, true)
  engine.save()
  assert.deepEqual(safeStorage(savedKey).cam, physical.toArray())
  key('Escape')
  assert.ok(!g.lens && engine.chase.visible)
  near(g.cam.p.distanceTo(physical), 0)
})

test('a held gamepad B toggles once, and right stick click poses the frozen character', t => {
  const {engine, g, connect, frame} = cameraHarness(t)
  const pad = connect()
  const press = b => { pad.buttons[b].pressed = true; frame(); frame(); pad.buttons[b].pressed=false; frame() }
  press(1)
  assert.equal(g.cfg.follow,false)
  press(1)
  assert.equal(g.cfg.follow,true)
  for(let i=0;i<9;i++)frame(.14)
  press(2)
  press(11)
  assert.ok(g.lens && engine.chase.front)
  press(1)
  assert.ok(!engine.chase.visible && g.cfg.follow)
  press(2)
  assert.ok(!g.lens && engine.chase.visible)
})

test('a bridge choice held on a gamepad cannot immediately interrupt the return flight', t => {
  const {g,connect,frame}=inputHarness(t)
  const pad=connect()
  pad.axes[0]=-.9
  frame(.12)
  pad.buttons[0].pressed=true
  frame(.04)
  pad.buttons[0].pressed=false
  frame(.27)
  assert.equal(g.choice,1)
  assert.ok(g.story>443.1&&g.guided)
  pad.axes[0]=0
  frame()
  pad.axes[0]=-.6
  frame()
  assert.equal(g.guided,false)
})

test('changing modes drops virtual inputs and photo gestures do not change gameplay', t => {
  const {engine,g,key,frame}=cameraHarness(t)
  engine.steer(1,.3)
  engine.hold('Space',true)
  key('KeyP')
  const at=g.cam.p.clone()
  key('KeyR')
  key('KeyE')
  assert.ok(engine.chase.holding)
  key('KeyE')
  assert.ok(!engine.chase.holding)
  key('KeyR')
  frame(.1)
  near(at.distanceTo(g.cam.p),0)
  engine.steer(-1,1)
  key('KeyH')
  frame(.1)
  near(at.distanceTo(g.cam.p),0)
  key('KeyP')
  const before=g.cam.p.clone()
  frame(.12)
  near(before.distanceTo(g.cam.p),0)
})

test('context loss freezes the clock and saves the unlocked bridge before returning to pause', t => {
  const {g, engine, canvas, send, frame} = inputHarness(t)
  g.snap(-1)
  const before = g.clock
  assert.equal(send(canvas, 'webglcontextlost'), false)
  frame(30)
  assert.equal(g.clock, before)
  const saved = safeStorage(savedKey)
  assert.equal(saved.choice, 0)
  assert.equal(saved.angle, -30)
  send(canvas, 'webglcontextrestored')
  assert.equal(engine.panel, 'pause')
  assert.equal(g.clock, before)
})
