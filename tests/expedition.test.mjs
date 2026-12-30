// node --test tests/expedition.test.mjs
// Use Vite for the same import.meta.glob factories the game uses. Only canvas
// painting, storage and the stage are stand-ins. All routes and colliders run.
import assert from 'node:assert/strict'
import {after, before, beforeEach, describe, test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {Group} from 'three'
import {createServer} from 'vite'

async function modules() {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    appType: 'custom',
    server: {middlewareMode: true, hmr: false, ws: false, watch: null},
    optimizeDeps: {noDiscovery: true, include: []},
  })
  try {
    return await Promise.all([
      'flight/world', 'flight/journey', 'odyssey/chart', 'odyssey/archive',
      'odyssey/excursion', 'odyssey/trial', 'odyssey/finale', 'flight/chase',
    ].map(name => server.ssrLoadModule('/src/' + name + '.ts')))
  } finally {
    await server.close()
  }
}
const [{V, defaults, altitude}, {stationary, copyPose, safeStorage, savedKey},
  {stops, regions, closestStop}, {Atlas, Ledger, sites, available, ledgerKey, excursionKey, currentKey},
  {Excursion}, {Trial, PORTALS}, {Finale}, {Chase}] = await modules()

const memory = new Map()
const gradient = () => ({addColorStop() {}})
const context = () => ({
  scale() {}, translate() {}, rotate() {}, transform() {}, save() {}, restore() {}, clip() {},
  beginPath() {}, closePath() {}, arc() {}, ellipse() {}, moveTo() {}, lineTo() {},
  stroke() {}, fill() {}, fillRect() {}, fillText() {},
  createRadialGradient: gradient, createLinearGradient: gradient,
})
const globals = {
  document: {createElement: () => ({getContext: context})},
  Path2D: class {ellipse() {} moveTo() {} bezierCurveTo() {} quadraticCurveTo() {}},
  localStorage: {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value)},
}
const previous = new Map()
before(() => {
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, {configurable: true, value})
  }
})
beforeEach(() => memory.clear())
after(() => {
  for (const [name, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
})

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance, 'expected ' + expected + ', got ' + actual)
}
function checkPose(cam) {
  assert.ok(cam.p.toArray().every(Number.isFinite) && altitude(cam.p) > 0)
  near(cam.q.length(), 1)
  assert.ok(cam.fov > 0 && cam.fov < 180)
}
function samePose(cam, expected) {
  near(cam.p.distanceTo(expected.p), 0)
  near(cam.q.angleTo(expected.q), 0)
  near(cam.fov, expected.fov)
}
function visit(room, cfg = {}) {
  const g = new Excursion({fx: new Group()}, {...defaults, tier: 'light', ...cfg}, room, new Ledger())
  g.cues = []
  g.sfx = cue => g.cues.push(cue)
  return g
}
function draw(g) {
  checkPose(g.view.pose)
  if (g instanceof Finale) return g.draw()
  const v = g.prepare()
  if (g.passage) return
  assert.equal(closestStop(g.cam.p), g.id)
  const eye = g.frame.toLocal(g.cam.p)
  v.realm.update({time: v.time, dt: v.step, eye,
    night: g.night, reaction: v.reaction, found: v.found, lowMotion: g.cfg.calm})
  if (g.guided && !g.lens) {
    const resolved = eye.clone()
    v.realm.resolve(resolved)
    assert.ok(resolved.distanceTo(eye) < .01, g.id + ' guide intersects scenery at ' + g.at)
  }
}
// Simulate every physics step. Sample the CPU side of rendering separately
// so the moving colliders, effect groups and camera transforms are exercised.
function run(g, seconds, input = {}, hz = 60, until) {
  const controls = {...stationary, ...input}
  const frames = Math.ceil(seconds * hz)
  for (let i = 0; i < frames && !until?.(); i++) {
    g.tick(1 / hz, controls)
    if (i % Math.ceil(hz / 6) === 0) draw(g)
  }
  draw(g)
  if (until) assert.ok(until(), 'timeout in ' + g.id + ' at ' + g.at + ', portal ' + g.trial?.step)
}
function snapshot(g) {
  assert.equal(g.save(), true)
  assert.equal(safeStorage(currentKey), 'excursion')
  return safeStorage(excursionKey)
}
function reload(g) {
  const save = snapshot(g)
  const fresh = visit(g.room, g.cfg)
  fresh.cues = g.cues
  assert.equal(fresh.restore(save), true)
  samePose(fresh.cam, g.cam)
  assert.equal(fresh.clock, g.clock)
  assert.equal(fresh.at, g.at)
  assert.equal(fresh.guided, g.guided)
  g.dispose()
  assert.equal(g.stage.fx.children.length, 0)
  return fresh
}

test('the chart exposes all six authored destinations and no unknown rooms', () => {
  assert.deepEqual(stops, ['whale', 'rain', 'lantern', 'ice', 'sand', 'loom'])
  assert.equal(PORTALS, 7)
  for (const id of stops) {
    assert.ok(available(id))
    assert.equal(closestStop(regions[id].frame.origin), id)
  }
  assert.equal(new Set(stops.map(id => sites[id].token)).size, stops.length)
  assert.equal(closestStop(new V()), undefined)
  assert.equal(available('missing'), false)
  assert.throws(() => new Atlas(true).enter('missing'))
})

test('the ledger preserves discovery order and compares valid times at millisecond precision', () => {
  memory.set(ledgerKey, '{invalid')
  assert.deepEqual(new Ledger().tokens, [])
  memory.set(ledgerKey, JSON.stringify({
    tokens: [null, 'rain', 'rain', 'whale', 'unknown', 1],
    scores: {rain: 12.345, ice: -1, whale: '8', sand: 0, unknown: 3},
  }))
  const ledger = new Ledger()
  assert.deepEqual(ledger.tokens, ['rain', 'whale'])
  assert.deepEqual(ledger.scores, {rain: 12.345})
  assert.equal(ledger.award('whale'), false)
  assert.equal(ledger.complete, false)
  for (const time of [0, -1, NaN, Infinity, .0001]) assert.equal(ledger.record('ice', time), false)
  for (const time of [15, 12.345, 12.3448]) assert.equal(ledger.record('rain', time), false)
  assert.ok(ledger.record('rain', 12.3128))
  assert.ok(ledger.award('ice'))
  assert.deepEqual(new Ledger().tokens, ['rain', 'whale', 'ice'])
  assert.deepEqual(new Ledger().scores, {rain: 12.313})
})

for (const id of stops) describe(id, () => {
  const atlas = new Atlas(true)
  let room
  before(() => { room = atlas.enter(id) })
  after(() => atlas.dispose())

  test('authored beats, manual takeover, F rejoin and repeatable interaction', () => {
    let g = visit(room)
    for (const beat of room.realm.route) {
      const pose = room.guide.at(beat.at)
      checkPose(pose)
      near(pose.p.distanceTo(g.frame.toWorld(...beat.p)), 0)
    }
    run(g, g.duration / 5)
    const start = g.cam.p.clone()
    run(g, .4, {strafe: 1, rise: .3})
    assert.ok(!g.guided && g.cam.p.distanceTo(start) > .1)
    g = reload(g)
    g.toggleGuide()
    assert.ok(g.navigating)
    run(g, 5, {}, 60, () => g.guided && !g.navigating)
    run(g, g.duration + 1, {}, 30, () => g.reached)
    assert.ok(g.ready && g.canAct && !g.found)
    samePose(g.cam, g.destination)
    g.act()
    assert.ok(g.shown && g.firstVisit && g.found)
    const cues = g.cues.length
    run(g, g.entry.time / 3)
    const reaction = g.reaction
    g.act()
    assert.equal(g.reaction, reaction)
    assert.equal(g.cues.length, cues)
    g = reload(g)
    assert.ok(g.shown && g.found)
    assert.equal(g.reaction, reaction)
    run(g, g.entry.time, {}, 60, () => g.ready)
    g.act()
    assert.ok(g.shown && !g.firstVisit)
    g.again()
    assert.ok(g.guided && !g.shown && !g.reached)
    g.act()
    assert.ok(g.reached && g.canAct && !g.shown)
    assert.deepEqual(new Ledger().tokens, [id])
  })

  test('the third-person camera clears the entire seven-ring route', () => {
    const g = visit(room)
    g.launchTrial()
    const rig = new Chase()
    const aspect = 16 / 9
    const dt = 1 / 60
    const input = {...stationary, ahead: 1}
    rig.reset(g, aspect)
    let prev = rig.shot(g, g.view.pose, aspect)
    let arm = prev.p.clone().sub(g.cam.p)
    for (let i = 0; i < 60 * 35 && !g.trial.done; i++) {
      g.tick(dt, input)
      rig.step(g, input, dt, aspect)
      const next = rig.shot(g, g.view.pose, aspect)
      const after = next.p.clone().sub(g.cam.p)
      assert.ok(rig.opacity > .96, 'lost the traveller at ' + g.clock)
      assert.ok(arm.distanceTo(after) < .48, 'camera jumped at ' + g.clock)
      assert.ok(prev.q.angleTo(next.q) < .055)
      prev = next
      arm = after
    }
    assert.ok(g.trial.done)
    g.dispose()
  })

  for (const hz of [24, 60, 144]) for (const auto of [false, true]) {
    const label = auto ? 'assisted F' : 'manual W'
    test(label + ' clears all portals once at ' + hz + ' Hz' + (hz === 24 ? ' with boost' : ''), () => {
      let g = visit(room, {calm: hz === 144})
      g.launchTrial()
      assert.ok(g.trial instanceof Trial)
      assert.equal(g.trial.group.parent, g.stage.fx)
      assert.equal(g.trial.gates.length, PORTALS)
      run(g, .5, {}, hz)
      assert.equal(g.trial.elapsed, 0)
      assert.ok(!g.trial.active)
      if (auto) g.toggleGuide()
      const input = {ahead: auto ? 0 : 1, boost: hz === 24}
      run(g, 30, input, hz, () => g.trial.step === 2)
      run(g, .4, input, hz)
      const elapsed = g.trial.elapsed
      assert.ok(elapsed > 0)
      if (hz === 60) g = reload(g)
      const race = g.trial
      assert.ok(race.active)
      assert.equal(race.step, 2)
      assert.equal(race.elapsed, elapsed)
      assert.equal(race.auto, auto)
      assert.equal(race.assisted, auto)
      run(g, 55, input, hz, () => race.done)
      const finalTime = race.elapsed
      assert.ok(finalTime > elapsed)
      run(g, 1, input, hz)
      assert.equal(race.elapsed, finalTime)
      assert.equal(race.step, PORTALS)
      assert.deepEqual(g.cues, ['gust', ...Array(PORTALS - 1).fill('ring'), 'finish'])
      assert.equal(race.record, !auto)
      assert.deepEqual(new Ledger().scores, auto ? {} : {[id]: Math.round(finalTime * 1000) / 1000})
      assert.deepEqual(new Ledger().tokens, [])
      assert.equal(safeStorage(excursionKey).trial, null)
      g.act()
      assert.ok(!g.trial && g.canAct)
      assert.equal(g.stage.fx.children.length, 0)
    })
  }
})

describe('camera and trial recovery', () => {
  const atlas = new Atlas(true)
  let room
  before(() => { room = atlas.enter('whale') })
  after(() => atlas.dispose())

  test('guided pan and zoom survive a photo save and the next simulation step', () => {
    const g = visit(room)
    run(g, 3)
    g.pan(183, -65)
    g.zoom(392)
    run(g, .2)
    const before = copyPose(g.cam)
    const clock = g.clock
    g.photograph(true)
    g.pan(-142, 20)
    g.zoom(-573)
    run(g, 1, {ahead: 1, turn: 1})
    assert.ok(g.cam.p.distanceTo(before.p) > .1)
    const fresh = visit(room)
    assert.ok(fresh.restore(snapshot(g)))
    assert.ok(!fresh.lens && fresh.guided)
    assert.equal(fresh.clock, clock)
    samePose(fresh.cam, before)
    g.photograph(false)
    for (const seconds of [.02, 1, 2]) {
      run(g, seconds)
      run(fresh, seconds)
      samePose(fresh.cam, g.cam)
    }
  })

  test('photo input freezes race clocks and leaves manual aiming intact', () => {
    const g = visit(room)
    g.launchTrial()
    const race = g.trial
    run(g, 15, {ahead: 1}, 60, () => race.step === 1)
    const before = copyPose(g.cam)
    const clocks = () => [g.clock, g.prepare().time, race.elapsed, race.age, race.step]
    const frozen = clocks()
    g.photograph(true)
    g.pan(143, -34)
    g.act()
    g.toggleGuide()
    g.emergency()
    run(g, 3, {turn: 1, ahead: 1, boost: true})
    assert.equal(race.group.visible, false)
    assert.deepEqual(clocks(), frozen)
    assert.deepEqual(snapshot(g).cam, before.p.toArray())
    assert.ok(g.cam.p.distanceTo(before.p) > .1)
    g.photograph(false)
    samePose(g.cam, before)
    run(g, 55, {ahead: 1}, 60, () => race.done)
    assert.ok(race.group.visible && race.record && !race.assisted)
    g.dispose()
  })

  test('emergency return and manual takeover keep a run unranked through reload', () => {
    let g = visit(room)
    g.ledger.record(g.id, 60)
    g.launchTrial()
    g.toggleGuide()
    run(g, 20, {}, 60, () => g.trial.step === 2)
    run(g, .3, {strafe: 1})
    assert.ok(!g.trial.auto && g.trial.assisted)
    g.emergency()
    near(g.cam.p.distanceTo(g.trial.previous), 0)
    g = reload(g)
    assert.ok(!g.trial.auto && g.trial.assisted)
    g.resetView()
    run(g, 55, {ahead: 1}, 60, () => g.trial.done)
    assert.equal(g.trial.record, false)
    assert.equal(new Ledger().scores[g.id], 60)
    g.launchTrial()
    assert.ok(!g.trial.active && !g.trial.assisted && !g.trial.step)
    assert.equal(g.stage.fx.children.length, 1)
    g.endTrial()
    assert.equal(g.stage.fx.children.length, 0)
  })

  test('restore rejects corrupt poses and replaces old effects even with the lens open', () => {
    const g = visit(room)
    const guide = snapshot(g)
    g.launchTrial()
    const saved = snapshot(g)
    const old = g.trial.group
    for (const bad of [null, {}, {...saved, id: 'ice'}, {...saved, version: -1},
      {...saved, cam: [0, 0]}, {...saved, cam: [0, 0, 0]}, {...saved, q: [0, 0, 0, 0]},
      {...saved, cam: [1, Infinity, 0]}, {...saved, q: [NaN, 0, 0, 1]}]) {
      assert.equal(g.restore(bad), false)
      assert.equal(g.trial.group, old)
    }
    g.photograph(true)
    run(g, .25, {rise: 1})
    assert.ok(g.restore(saved))
    assert.ok(!g.lens)
    assert.equal(old.parent, null)
    assert.equal(g.stage.fx.children.length, 1)
    assert.deepEqual(snapshot(g).cam, saved.cam)
    assert.ok(g.restore({...saved, trial: {auto: true, assisted: false, step: -1, elapsed: NaN}}))
    assert.ok(g.trial.active && g.trial.assisted && g.trial.auto)
    assert.equal(g.trial.step, 0)
    assert.equal(g.trial.elapsed, 0)
    assert.ok(g.restore({...guide, clock: Infinity, focus: NaN, fov: -4, time: NaN}))
    assert.ok(!g.trial && g.guided)
    assert.equal(g.stage.fx.children.length, 0)
    run(g, .25)
    assert.ok(Number.isFinite(g.clock))
  })

  test('a swept pass hits the target once and a parallel near miss never counts', () => {
    const race = new Trial(room)
    const {p, q, r} = race.goal
    const at = (x, z) => new V(x * r, 0, z * r).applyQuaternion(q).add(p)
    const pass = x => race.tick(1 / 24, at(x, -3), at(x, 3))
    assert.equal(pass(0), false)
    race.active = true
    assert.equal(pass(1.2), false)
    assert.equal(pass(0), true)
    assert.equal(pass(0), false)
    assert.equal(race.step, 1)
    race.dispose()
  })
})

for (const low of [true, false]) {
  test((low ? 'light' : 'full') + ' atlas evicts the oldest room and releases shared resources once', t => {
    const atlas = new Atlas(low)
    t.after(() => atlas.dispose())
    const retained = !low && atlas.enter('ice')
    const first = atlas.enter('whale')
    const root = first.realm.root
    const scene = new Group()
    scene.add(root)
    const disposals = new Map()
    function watch(item) {
      if (disposals.has(item)) return
      disposals.set(item, 0)
      item.addEventListener('dispose', () => disposals.set(item, disposals.get(item) + 1))
    }
    root.traverse(node => {
      if (node.geometry) watch(node.geometry)
      for (const {value} of Object.values(node.material?.uniforms ?? {})) {
        if (value?.isTexture) watch(value)
      }
    })
    assert.ok([...disposals.keys()].some(item => item.isTexture))
    if (retained) assert.equal(atlas.enter('ice'), retained)
    assert.ok([...disposals.values()].every(n => n === 0))
    const latest = atlas.enter('loom')
    assert.equal(atlas.cache.size, low ? 1 : 2)
    assert.ok(!atlas.cache.has('whale'))
    assert.equal(root.parent, null)
    if (retained) assert.equal(atlas.enter('ice'), retained)
    assert.equal(atlas.enter('loom'), latest)
    assert.notEqual(atlas.enter('whale'), first)
    atlas.dispose()
    assert.equal(atlas.cache.size, 0)
    for (const [item, count] of disposals) assert.equal(count, 1, item.type ?? item.constructor.name)
  })
}

test('continuous tour awards all keepsakes, follows each passage and returns home', t => {
  const atlas = new Atlas(true)
  t.after(() => atlas.dispose())
  memory.set(savedKey, '{"chapter":4}')
  for (const [index, id] of stops.entries()) {
    let g = visit(atlas.enter(id))
    g.sequence = true
    run(g, g.duration / 4, {}, 30)
    g = reload(g)
    assert.equal(g.sequence, true)
    run(g, g.duration + g.entry.time + 10, {}, 30, () => !!g.passage)
    const pass = g.passage
    assert.equal(pass.to, stops[index + 1] ?? 'home')
    assert.equal(pass.root.parent, g.stage.fx)
    assert.ok(g.reached && g.found && g.ready)
    assert.deepEqual(new Ledger().tokens, stops.slice(0, index + 1))
    assert.equal(g.ledger.complete, index === stops.length - 1)
    run(g, pass.duration + 1, {}, 30, () => pass.complete)
    assert.equal(pass.root.visible, true)
    g.dispose()
    assert.equal(g.stage.fx.children.length, 0)
  }
  assert.deepEqual(safeStorage(savedKey), {chapter: 4})
})

test('the encore follows discovery order, ends and replays without replacing either save', () => {
  const order = [...stops].reverse()
  const ledger = new Ledger()
  for (const id of order) ledger.award(id)
  memory.set(savedKey, '{"chapter":2}')
  memory.set(excursionKey, '{"id":"whale"}')
  const before = new Map(memory)
  const g = new Finale({fx: new Group()}, {...defaults, tier: 'light'}, new Ledger())
  const cues = []
  g.sfx = name => cues.push(name)
  assert.deepEqual(g.order, order)
  assert.ok(g.boat && g.parade)
  run(g, g.voyage.duration + 2, {}, 30)
  assert.ok(g.finished)
  assert.equal(cues.filter(name => name === 'ring').length, stops.length)
  assert.equal(g.save(), false)
  g.act()
  assert.ok(!g.finished && g.guided)
  near(g.at, 0)
  g.dispose()
  assert.equal(g.stage.fx.children.length, 0)
  assert.deepEqual(memory, before)
})
