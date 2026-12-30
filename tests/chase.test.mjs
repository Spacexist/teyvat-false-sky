import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {Group} from 'three'

async function modules(){
  const server=await createServer({root:fileURLToPath(new URL('../',import.meta.url)),
    configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,ws:false,watch:null},
    optimizeDeps:{noDiscovery:true,include:[]}})
  try{
    return await Promise.all(['flight/world','flight/journey','flight/chase','flight/clearance','odyssey/chart',
      'odyssey/archive','odyssey/excursion','zones/tide','zones/island'].map(k=>server.ssrLoadModule('/src/'+k+'.ts')))
  }finally{await server.close()}
}
const [w,{Journey,stationary,copyPose},{Chase,nearestView,furthestView},{Clearance},
  {regions,stops,Itinerary},{Ledger},{Excursion},{createTide},{createIsland}]=await modules()
const {V,Q,defaults,altitude,north,right,up,orbit,city,roof,tide,isle,gate,fromFrame}=w
const stage={beach:createTide(true),island:createIsland(true),fx:new Group()}
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null,setItem:()=>{}}})
const near=(n,expected=0,error=.00001)=>assert.ok(Math.abs(n-expected)<error, n+' != '+expected)
const wide=16/9
const step=1/60
function run(g=new Journey(stage,{...defaults}),aspect=wide){
  const rig=new Chase()
  rig.reset(g,aspect)
  const shot=()=>rig.shot(g,g.view.pose,aspect)
  function tick(seconds,inputs={},rate=60){
    const c={...stationary,...inputs}
    for(let i=0;i<Math.round(seconds*rate);i++){
      if(!rig.moveLens(g,c,1/rate))g.tick(1/rate,c)
      rig.step(g,c,1/rate,aspect)
    }
    return shot()
  }
  return {g,rig,shot,tick}
}
function project(point,camera,aspect=wide){
  const obj=point.clone().sub(camera.p).applyQuaternion(camera.q.clone().invert())
  const h=-obj.z*2*Math.tan(camera.fov*Math.PI/360)
  return [.5+obj.x/h/aspect,.5-obj.y/h,-obj.z]
}
function safe(camera){
  assert.ok(camera.p.toArray().every(Number.isFinite))
  near(camera.q.length(),1)
  assert.ok(camera.fov>20&&camera.fov<110)
}
function same(a,b){near(a.p.distanceTo(b.p));near(a.q.angleTo(b.q));near(a.fov,b.fov)}

test('third person is the default and the opening leaves room for the falling star',()=>{
  const {g,rig,shot}=run()
  const before=copyPose(g.cam)
  const view=shot()
  safe(view)
  assert.equal(rig.opacity,1)
  const [x,y,z]=project(rig.actor.anchor,view)
  near(x,.5)
  assert.ok(y>.60&&y<.7&&z>4.3)
  assert.ok(project(rig.actor.anchor.clone().addScaledVector(up,.76),view)[1]>.5)
  assert.ok(project(rig.actor.anchor.clone().addScaledVector(up,-.99),view)[1]<.88)
  same(before,g.cam)
  assert.notEqual(view.p,g.cam.p)
})

test('holding still allows a full orbit, even when the camera passes in front',()=>{
  const {g,rig,tick}=run()
  g.free()
  const pos=g.cam.p.clone(),heading=rig.actor.orientation.clone()
  rig.pan(g,Math.PI/.0033,0)
  const first=tick(step)
  assert.ok(first.q.angleTo(g.cam.q)>1.6)
  const reverse=tick(1.6)
  near(heading.angleTo(rig.actor.orientation))
  near(pos.distanceTo(g.cam.p))
  assert.ok(reverse.p.z<pos.z-4)
  rig.pan(g,Math.PI/.0033,0)
  assert.ok(tick(1.5).p.z>pos.z+4)
})

test('steering turns the body without banking the horizon or oscillating the lens',()=>{
  const {g,rig,tick}=run()
  const view=tick(1,{ahead:1})
  assert.equal(g.guided,false)
  assert.ok(rig.actor.motion.glide>.67)
  const turning=tick(.19,{strafe:1})
  assert.ok(rig.actor.motion.bank>.35)
  near(view.q.angleTo(turning.q))
  const steady=tick(.9,{strafe:1})
  near(north.clone().applyQuaternion(rig.actor.orientation).dot(right),1,.006)
  assert.ok(rig.actor.motion.bank<.05)
  assert.ok(Math.abs(right.clone().applyQuaternion(steady.q).dot(g.flightUp))<.001)
  tick(.9,{ahead:1,boost:true})
  assert.ok(rig.actor.motion.boost>.9)
  tick(2)
  assert.ok(rig.actor.motion.glide<.01)
  const hover=tick(.31)
  same(hover,tick(1))
})

test('an orbit never flips, including steep angles at a pole',()=>{
  for(const sky of [up,right,north,up.clone().negate()]){
    const q=new Q().setFromUnitVectors(north,sky)
    for(let i=0;i<6;i++){
      q.copy(orbit(q,sky,11.3,(i%2?1:-1)*38))
      near(q.length(),1)
      near(right.clone().applyQuaternion(q).dot(sky))
      assert.ok(up.clone().applyQuaternion(q).dot(sky)>.04)
    }
  }
})

test('the spring arm retracts at the stone columns and rises above the steps',()=>{
  const {g}=run()
  const clearance=new Clearance()
  clearance.region(g)
  const arm=new V(0,.5,6)
  const wall=clearance.sweep(new V(2.4,1.38,1),up,arm)
  assert.ok(wall.reach>.4&&wall.reach<.7)
  const low=new V(0,-3,5)
  const p=new V(0,1.2,.6)
  const res=clearance.sweep(p,up,low)
  near(res.reach,1)
  assert.ok(p.clone().add(low).y>.93)
  near(low.length(),Math.sqrt(34))
})

test('water and a closed sky stay on their own side of the boom',()=>{
  for(const [frame,y] of [[tide,.245],[gate,-.43],[gate,.41]]){
    const g=new Journey(stage,{...defaults})
    g.free()
    g.cam=fromFrame(frame,[0,y,0],[0,y+(y<0?-8:8),-8])
    const {shot,rig}=run(g)
    safe(shot())
    const d=frame.toLocal(shot().p).y
    assert.ok(d*Math.sign(y)>.18)
    if(frame===tide)assert.ok(rig.actor.anchor.y>1.07)
  }
})

test('looking down at a closed sky and opening it never flips the horizon',()=>{
  for(const calm of [false,true])for(const aspect of [wide,390/844]){
    const g=new Journey(stage,{...defaults,calm})
    g.free()
    g.cam=fromFrame(gate,[1,-.38,0],[1,-.38,-1])
    const {shot,tick}=run(g,aspect)
    let prev=copyPose(shot())
    for(let i=0;i<335;i++){
      if(i===116)g.breakSky()
      const view=tick(step,{pitch:i<116?1:0})
      safe(view)
      const angle=prev.q.angleTo(view.q)
      assert.ok(angle<.066,'sudden pitch of '+angle+' at frame '+i)
      assert.ok(prev.p.distanceTo(view.p)<.53,'bump at frame '+i)
      if(i<116)assert.ok(altitude(view.p)<roof)
      prev=copyPose(view)
    }
    assert.ok(altitude(prev.p)>roof)
  }
})

test('looking up from the coast and turning beside a pillar do not jolt the view',()=>{
  for(const close of [false,true]){
    const g=new Journey(stage,{...defaults,calm:close})
    g.free()
    if(close)g.cam=fromFrame(tide,[2.4,2,4.55],[2.4,2+Math.tan(85*Math.PI/180),3.55])
    const {shot,tick}=run(g)
    let before=copyPose(shot())
    for(let i=0;i<245;i++){
      const frame=tick(step,close?{turn:1}:{pitch:-.3})
      if(!close)assert.ok(before.p.distanceTo(frame.p)<.21)
      assert.ok(before.q.angleTo(frame.q)<.046)
      before=copyPose(frame)
    }
  }
})

test('the traveller stays above the bridge deck and below the closed sky',()=>{
  for(const [frame,y] of [[city,.21],[gate,-.38],[gate,.38]]){
    const g=new Journey(stage,{...defaults})
    g.free()
    g.cam=fromFrame(frame,[0,y,0],[0,y,-1])
    const {rig}=run(g)
    const height=frame.toLocal(rig.actor.anchor).y
    if(y<0)assert.ok(height<-.75)
    else assert.ok(height>1.08)
  }
})

test('portrait screen photography preserves its wide field of view on the first zoom tick',()=>{
  for(const follow of [false,true]){
    const frame=regions.lantern.frame
    const realm={resolve(){},root:new Group()}
    const guide=new Itinerary([{p:[0,14,22],look:[0,8,0],at:0},{p:[0,14,18],look:[0,8,0],at:16}],frame)
    const g=new Excursion(stage,{...defaults,follow},{realm,guide,id:'lantern'},new Ledger())
    const ratio=390/844
    const {rig,shot}=run(g,ratio)
    const original=copyPose(shot())
    rig.photograph(g,ratio)
    same(g.cam,original)
    g.zoom(1)
    near(g.cam.fov,original.fov,.025)
    g.dispose()
  }
})

test('recentering while holding forward steers toward the star without snapping the camera',()=>{
  const {g,rig,tick}=run()
  g.free()
  rig.pan(g,530,0)
  const view=tick(1.4)
  const toward=g.target.clone().sub(g.cam.p).normalize()
  g.resetView()
  const first=tick(step,{ahead:1})
  assert.ok(first.q.angleTo(view.q)<.091)
  assert.ok(north.clone().applyQuaternion(g.cam.q).dot(toward)>.99)
})

test('the front portrait finds a clear angle beside a stone column',()=>{
  const g=new Journey(stage,{...defaults})
  g.free()
  g.cam=fromFrame(tide,[2.733,2,6.1],[2.733,2,5.1])
  const {shot,tick,rig}=run(g)
  rig.photograph(g,wide)
  rig.turnPortrait(g)
  assert.ok(rig.front)
  for(let i=0;i<48;i++){
    const p=shot().p.clone()
    stage.beach.resolve(p)
    near(p.distanceTo(g.cam.p),0,.003)
    tick(step,{turn:-.35})
  }
})

test('a hidden character keeps the same lens controls and cannot cause a position snap',()=>{
  const {g,rig,shot,tick}=run()
  rig.photograph(g,wide)
  rig.show=false
  const hidden=copyPose(tick(2,{ahead:-1,boost:true}))
  rig.show=true
  same(hidden,shot())
  const next=tick(step,{ahead:1})
  assert.ok(hidden.p.distanceTo(next.p)<.17)
})

test('hover preserves facing across a screen rotation and a save round trip',()=>{
  const {g,rig,tick}=run()
  g.free()
  rig.pan(g,Math.PI/.0033,0)
  tick(1.5)
  const heading=rig.actor.orientation.clone()
  rig.shot(g,g.view.pose,9/16)
  near(rig.actor.orientation.angleTo(heading))
  const old=localStorage.setItem
  let json
  try{
    localStorage.setItem=(_,value)=>{json=value}
    g.save()
  }finally{localStorage.setItem=old}
  const fresh=new Journey(stage,{...defaults})
  assert.ok(fresh.restore(JSON.parse(json)))
  near(run(fresh).rig.actor.orientation.angleTo(heading))
})

test('boosting at orbital speed cannot outrun the camera',()=>{
  const g=new Journey(stage,{...defaults})
  g.free()
  g.cam=fromFrame(w.horizon,[0,0,0],[0,0,-1])
  const {rig,tick}=run(g)
  for(let i=0;i<50;i++){
    const eye=tick(.1,{ahead:1,boost:true},30)
    assert.ok(eye.p.distanceTo(g.cam.p)<7)
    assert.equal(rig.opacity,1)
    safe(eye)
  }
  assert.ok(g.speed>8000)
  assert.ok(altitude(g.cam.p)>roof)
})

test('photography freezes the body while the lens can orbit, translate and face her',()=>{
  const {g,rig,shot,tick}=run()
  tick(1,{ahead:1})
  const original=copyPose(g.cam),rendered=copyPose(shot()),now=g.clock
  const saved=JSON.stringify(rig.actor.motion)
  rig.photograph(g,wide)
  same(g.cam,rendered)
  assert.ok(rig.portrait&&rig.visible&&g.lens)
  rig.turnPortrait(g)
  assert.ok(rig.front)
  const eye=copyPose(shot())
  assert.ok(eye.p.z<rig.actor.anchor.z-1)
  rig.pan(g,143,29)
  const moved=tick(.34,{ahead:.53,turn:-1})
  assert.ok(moved.p.distanceTo(eye.p)>.1)
  rig.show=false
  assert.equal(rig.visible,false)
  rig.turnPortrait(g)
  same(shot(),rendered)
  near(g.clock,now)
  assert.equal(JSON.stringify(rig.actor.motion),saved)
  rig.photograph(g,wide)
  same(g.cam,original)
  same(shot(),rendered)
  assert.equal(g.lens,false)
})

test('switching the camera preserves the flight and restores a clean landscape',()=>{
  const {g,rig,tick}=run()
  g.free()
  const origin=copyPose(g.cam)
  g.cfg.follow=false
  same(tick(1.2),origin)
  assert.equal(rig.opacity,0)
  rig.photograph(g,wide)
  same(g.cam,origin)
  assert.equal(rig.portrait,false)
  rig.photograph(g,wide)
  g.cfg.follow=true
  const shot=tick(1.3)
  assert.equal(rig.opacity,1)
  assert.ok(shot.p.distanceTo(g.cam.p)>4)
  same(g.cam,origin)
})

test('the star gesture only changes the photograph, preserving flight and the frozen pose',()=>{
  const {g,rig,tick}=run()
  tick(.61,{ahead:1})
  const before=copyPose(g.cam)
  const frozen={...rig.actor.motion}
  rig.poseForPhoto()
  assert.equal(rig.portrayal,rig.actor.motion)
  rig.photograph(g,wide)
  rig.turnPortrait(g)
  rig.show=false
  rig.poseForPhoto()
  assert.ok(rig.holding&&rig.visible)
  assert.deepEqual(rig.portrayal,{...frozen,reach:1})
  tick(.71,{turn:.35,rise:.28})
  assert.deepEqual(rig.actor.motion,frozen)
  rig.poseForPhoto()
  assert.equal(rig.portrayal.reach,0)
  rig.poseForPhoto()
  rig.photograph(g,wide)
  same(g.cam,before)
  assert.equal(rig.portrayal,rig.actor.motion)
  rig.photograph(g,wide)
  assert.equal(rig.holding,false)
})

test('the camera detaches for the bridge mechanism and the instrument',()=>{
  const g=new Journey(stage,{...defaults})
  g.jump(6)
  const {rig,tick}=run(g)
  same(tick(4.3),g.cam)
  assert.ok(g.waiting)
  assert.equal(rig.visible,false)
  g.snap(-1);g.lock()
  tick(1)
  assert.equal(g.choice,-1)
  g.free();g.inspect()
  same(tick(5),g.cam)
  assert.ok(g.cityView)
  assert.equal(rig.visible,false)
})

test('every chapter and narrow screen gets finite framing at either zoom limit',()=>{
  const g=new Journey(stage,{...defaults})
  const {rig}=run(g)
  for(const a of [19/9,wide,1,9/16]){
    for(const distance of [nearestView,furthestView]){
      g.cfg.distance=distance
      for(let i=0;i<8;i++){
        g.jump(i)
        rig.reset(g,a)
        const frame=rig.shot(g,g.view.pose,a)
        safe(frame)
        if(rig.opacity>.99){
          const [x,y,z]=project(rig.actor.anchor,frame,a)
          if(i===4)assert.ok(x>.48&&x<.8)
          else near(x,.5,.018)
          assert.ok(y>.54&&y<.8&&z>2)
        }
      }
    }
  }
})

test('animation damping stays consistent at 30, 60 and 120 Hz',()=>{
  const results=[]
  for(const hz of [30,60,120]){
    const {rig,g,tick}=run()
    g.free()
    g.pan(34,-15)
    const shot=tick(.5,{ahead:1},hz)
    results.push([shot.q,rig.actor.motion.glide,rig.actor.orientation])
  }
  for(const [q,glide,body] of results.slice(1)){
    near(q.angleTo(results[0][0]),0,.01)
    near(glide,results[0][1],.04)
    near(body.angleTo(results[0][2]),0,.01)
  }
})

test('guided homecoming clears the stone pillars without an abrupt push in',()=>{
  for(const distance of [nearestView,1,furthestView]){
    const g=new Journey(stage,{...defaults,distance})
    g.jump(6)
    const {rig,tick}=run(g)
    tick(4.1)
    g.lock(1)
    while(g.story<614)g.tick(step,stationary)
    rig.reset(g,wide)
    let previous=rig.shot(g,g.view.pose,wide).p.clone().sub(g.cam.p)
    while(g.story<628){
      const eye=tick(step)
      const arm=eye.p.clone().sub(g.cam.p)
      assert.ok(arm.distanceTo(previous)<.065, 'arm jumped at '+g.story)
      assert.ok(rig.opacity>.99)
      previous=arm
    }
  }
})

test('fast pointer input is bounded and reduced motion has a lower angular speed',()=>{
  for(const calm of [false,true]){
    const g=new Journey(stage,{...defaults,calm})
    const {shot,tick,rig}=run(g)
    g.free()
    const before=copyPose(shot())
    rig.pan(g,900,0)
    const first=tick(step)
    assert.ok(first.q.angleTo(before.q)<(calm?2.3:5.5)*step)
    assert.equal(rig.actor.motion.calm,calm)
    safe(tick(1.9))
  }
})

test('taking the controls at a destination eases the traveller back to the centre',()=>{
  const frame=regions.ice.frame
  const realm={resolve(){},root:new Group()}
  const guide=new Itinerary([{p:[0,4,22],look:[0,8,0],at:0},{p:[0,4,18],look:[0,8,0],at:16}],frame)
  const g=new Excursion(stage,{...defaults},{realm,guide,id:'ice'},new Ledger())
  g.center()
  const {shot,tick,rig}=run(g)
  const x=()=>project(rig.actor.anchor,shot())[0]
  assert.ok(x()<.29)
  g.act()
  tick(.39)
  assert.ok(rig.actor.motion.reach>.92)
  tick(step,{ahead:1})
  assert.ok(x()<.32)
  tick(1.9,{ahead:1})
  near(x(),.5,.002)
  g.dispose()
})

for(const id of stops)test(id+' places the ring in world space and scores at the body',()=>{
  const frame=regions[id].frame
  const realm={resolve(){},root:new Group()}
  const route=[{p:[0,14,100],look:[0,14,0],at:0},{p:[0,14,0],look:[0,14,-100],at:10}]
  const guide=new Itinerary(route,frame)
  const x=new Excursion(stage,{...defaults},{realm,guide,id},new Ledger())
  x.launchTrial()
  const {rig,shot,tick}=run(x)
  x.prepare(true,shot().p)
  const ring=x.trial.group.children[0]
  near(ring.position.clone().add(shot().p).distanceTo(x.trial.goal.p))
  const goal=x.trial.goal.p.clone(),r=x.trial.goal.r
  let eye
  for(let i=0;i<200&&!x.trial.step;i++)eye=tick(step,{ahead:1})
  assert.equal(x.trial.step,1)
  assert.ok(x.cam.p.distanceTo(goal)<r)
  assert.ok(eye.p.distanceTo(goal)>r)
  assert.ok(rig.visible)
  x.dispose()
})
