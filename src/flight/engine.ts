import * as T from 'three'
import { Stage,graphics } from '../render/stage'
import { Instrument } from '../render/instrument'
import { buildVolume } from '../render/volume'
import { Journey, type Controls, savedKey, prefsKey, safeStorage, persist,stationary,loadHistory } from './journey'
import { Soundstage } from './sound'
import { Chase,nearestView,furthestView } from './chase'
import { places,clamp,defaults, type Tier, type Settings, smooth } from './world'
import { Atlas,Ledger,available,sites,excursionKey,currentKey,isPlace } from '../odyssey/archive'
import { type Place,closestStop,regions } from '../odyssey/chart'
import { Excursion } from '../odyssey/excursion'
import { Finale } from '../odyssey/finale'
import type {Visit} from '../render/stage'

export type Panel = 'settings'|'keys'|'map'|'pause'|'confirm'|'trips'|'atlas'|null
const isNav=(e:Event)=>e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement
const raf=()=>new Promise<void>(ok=>requestAnimationFrame(()=>ok()))
function resolveSettings(raw:Partial<Settings>,weak:boolean):Settings {
  const s={...defaults,tier:weak?'light' as Tier:'film' as Tier}
  if(!raw)return s
  if(['film','high','light'].includes(String(raw.tier)))s.tier=raw.tier!
  if(Number.isFinite(raw.distance))s.distance=clamp(raw.distance!,nearestView,furthestView)
  for(const key of ['calm','hints','contrast','invert','hud','follow'] as const)if(typeof raw[key]==='boolean')s[key]=raw[key]!
  for(const key of ['speed','volume','music','sensitivity','resolution'] as const)if(Number.isFinite(raw[key]))s[key]=clamp(raw[key]!,key==='music'||key==='volume'?0:.25,key==='speed'?5:key==='sensitivity'?2.5:key==='resolution'?1.35:1)
  return s
}
export class Engine {
  canvas:HTMLCanvasElement
  ctx:ReturnType<typeof graphics>|null=null
  game:Journey|null=null
  scene:Stage|null=null
  instrument:Instrument|null=null
  sound=new Soundstage()
  chase=new Chase()
  atlas:Atlas|null=null
  ledger=new Ledger()
  recent=safeStorage(excursionKey)
  latest=safeStorage(currentKey)
  nearby?:Place
  cfg:Settings
  panel:Panel=null
  running=false
  booting=false
  error=''
  progress=0
  saved=safeStorage(savedKey)
  callback=()=>{}
  refreshUI=0
  frameID=0
  last=0
  toastText=''
  hint=''
  capture=false
  hidden=false
  muted=false
  activeTier:Tier='film'
  fps=0
  delta=0
  aim=new T.Vector3()
  private altTime=0
  private toastID=0
  private held=new Set<string>()
  private analog={...stationary}
  private prevButtons:boolean[]=[]
  private waitForNeutral=false
  private drag:{x:number,y:number,t:number,id:number,turn:boolean,dist:number}|null=null
  private resetTime=0
  private startedAt=0
  private blocked=false
  private touches=new Map<number,[number,number]>()
  private pinchLength=0
  private padReset=0
  private idle=0
  private flashFrame=false
  private flicker=false
  private backPanel:Panel=null
  private restoreAfterPanel=false
  private epoch=0
  private active=true
  private steps=0
  private lastFpsTime=0
  private dropTimer=0
  constructor(node:HTMLCanvasElement){
    this.canvas=node
    try{
     this.ctx=graphics(node)
    }catch{this.error='浏览器没有提供 WebGL 2。请在浏览器设置里开启硬件加速，再重新打开。'}
    this.cfg=resolveSettings(safeStorage(prefsKey),this.ctx?.weak||false)
    this.activeTier=this.cfg.tier
    this.muted=this.cfg.volume===0
    if(this.saved?.version!==2||!Number.isInteger(this.saved?.chapter)||!places[this.saved.chapter])this.saved=null
    if(!isPlace(this.recent?.id)||this.recent.version!==1||!available(this.recent.id))this.recent=null
    window.addEventListener('keydown',this.down)
    window.addEventListener('keyup',this.up)
    window.addEventListener('blur',this.blur)
    window.addEventListener('pagehide',this.save)
    window.addEventListener('resize',this.resized)
    document.addEventListener('visibilitychange',this.visibility)
    node.addEventListener('pointerdown',this.press)
    node.addEventListener('pointermove',this.dragging)
    node.addEventListener('pointerup',this.release)
    node.addEventListener('pointercancel',this.drop)
    node.addEventListener('wheel',this.wheel,{passive:false})
    node.addEventListener('webglcontextlost',this.lost)
    node.addEventListener('webglcontextrestored',this.contextBack)
    node.oncontextmenu=e=>e.preventDefault()
    this.frameID=requestAnimationFrame(this.loop)
  }
  get loaded(){return !!this.scene&&!this.booting}
  get excursion(){return this.game instanceof Excursion?this.game:undefined}
  get finale(){return this.game instanceof Finale?this.game:undefined}
  get lastArea():Place|undefined{return this.latest==='excursion'&&this.recent?this.recent.id:undefined}
  get canResume(){return !!this.saved||!!this.lastArea}
  get placeName(){return this.finale?'第七道回声':this.excursion?.title??places[this.game?.chapter||0].name}
  get helpOn(){return this.cfg.hints&&this.idle<4.5}
  get topAction(){
    const j=this.game
    if(!j)return ''
    if(this.finale)return this.finale.finished?'再次出航':'下一幕'
    if(this.excursion)return this.excursion.canAct?this.excursion.entry.act:'直达终点'
    if(this.nearby)return '探访'+sites[this.nearby].name
    return j.cityView?'离开星仪':j.nearSphere?'观察星仪':j.atCover?(j.covered?'打开遮片':'合上遮片'):j.nearCity&&!j.choice&&!j.waiting?'靠近转桥':j.atSea?(j.replaySkip?'跳到出桥':'重放星轨'):Math.abs(j.height-12000)<7&&!j.open?'推开天幕':''
  }
  action(){
    if(this.nearby&&!this.excursion){void this.explore(this.nearby);return}
    this.game?.act()
  }
  readout(){
    const j=this.game
    if(!j)return ''
    const t=j.story
    if(j.cityView)return '镜中那颗星，走过你来时的路。'
    if(j.message)return j.message
    if(j.waiting)return ''
    if(j.arrived&&j.readingNow&&j.reading>=4&&j.reading<4+j.replayWait)return '那颗星，正等着你松手。'
    if(!this.cfg.hints||!j.guided||j.navigating)return ''
    if(t<8.6)return '今夜，第六星过桥。'
    if(t>9&&t<17)return '刚才那颗星，好像拐了一个弯。'
    if(t>75&&t<85)return '往上飞。云顶还留着一点黄昏。'
    if(t>120&&t<129)return '水往下落，只有几滴在逆风而上。'
    if(t>176&&t<184)return '你还记得，海边那道缺口吗？'
    if(t>213&&t<221)return '头顶那一朵云，已经很久没有动过了。'
    if(t>231&&t<237)return '星星在天上，投下了影子。'
    if(t>318&&t<326)return '再远一点。地平线有两层。'
    if(t>398&&t<405)return '屋顶朝下，灯火朝上。'
    if(t>416&&t<424)return '原来那个弯，是一座桥。'
    if(t>439&&t<443)return '这一次，轮到你来转动它。'
    if(t>459&&t<466)return j.choice===1?'一扇窗，等到了它的灯。':'钟声会比光慢半拍。'
    if(t>570&&t<577)return '回去看看，那片海。'
    return ''
  }
  update<K extends keyof Settings>(key:K,value:Settings[K]){
    this.cfg[key]=value;persist(prefsKey,this.cfg)
    if(key==='volume')this.muted=(value===0)
    this.callback()
  }
  toast(msg:string,delay=2600){
    this.toastText=msg;clearTimeout(this.toastID)
    this.toastID=window.setTimeout(()=>{this.toastText='';this.callback()},delay);this.callback()
  }
  async boot(){
   if(this.scene&&this.activeTier===this.cfg.tier)return true
   if(!this.ctx||this.booting)return false
   this.booting=true;this.progress=8;this.error='';this.callback()
   const old=this.game
   const restoreArea=this.running?this.excursion?.id:undefined
   const finalTime=this.running?this.finale?.at:undefined
   if(old&&this.running){old.save();this.refreshSaves()}
   try{
    await raf()
    if(this.scene){
      this.excursion?.dispose();this.finale?.dispose();this.atlas?.dispose()
      this.scene.dispose();this.ctx=graphics(this.canvas);this.scene=null
    }
    this.progress=24;this.callback()
    const vol=await buildVolume(this.cfg.tier==='light')
    this.progress=48;this.callback()
    await raf()
    if(!this.active)return false
    this.scene=new Stage(this.ctx,vol,this.cfg)
    this.activeTier=this.cfg.tier
    this.instrument=new Instrument()
    this.scene.fx.add(this.instrument.group)
    this.atlas=new Atlas(this.activeTier==='light')
    this.game=finalTime!==undefined?new Finale(this.scene,this.cfg,this.ledger):restoreArea?new Excursion(this.scene,this.cfg,this.atlas.enter(restoreArea),this.ledger):new Journey(this.scene,this.cfg)
    this.game.sfx=this.sound.cue
    if(finalTime!==undefined)this.finale?.seek(finalTime)
    else if(restoreArea&&this.recent)this.game.restore(this.recent)
    else if(this.saved&&this.running)this.game.restore(this.saved)
    this.chase.reset(this.game,this.aspect)
    this.progress=79;this.callback()
    await raf()
    this.render()
    this.progress=100;this.callback()
    await raf()
    return true
   }catch(e){
    console.error(e)
    this.error='场景初始化未完成。可切换到轻量画质后重新进入。'
    if(this.scene){this.scene.dispose();this.scene=null}
    this.ctx=graphics(this.canvas)
    return false
   }finally{this.booting=false;this.callback()}
  }
  private get aspect(){return innerWidth/Math.max(innerHeight,1)}
  private prepareFlight(){
    if(this.game)this.chase.reset(this.game,this.aspect)
    this.sound.pause(false)
    this.linkUI(true);this.resetTime=0;this.backPanel=null
    this.running=true;this.hidden=false;this.panel=null;this.resetTimer()
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  }
  async encore(){
    if(this.booting||this.capture||!this.ledger.complete)return
    const clean=this.hidden&&!!this.excursion?.passage
    this.sound.unlock();this.save()
    const ready=await this.boot()
    if(!ready||!this.scene)return
    this.booting=true;this.progress=57;this.callback()
    try{
      await raf()
      const coda=new Finale(this.scene,this.cfg,this.ledger)
      coda.sfx=this.sound.cue
      coda.history=loadHistory(this.saved?.history)
      this.drop();this.excursion?.dispose();this.finale?.dispose()
      this.game=coda;this.nearby=undefined
      this.progress=87;this.callback()
      await raf()
      this.prepareFlight();this.hidden=clean;this.render();this.progress=100
      await raf()
      this.error=''
    }catch(reason){
      console.error(reason);this.error='夜航未能载入，可在设置里切换轻量画质。'
      this.running=false;this.panel=null;this.sound.pause(true)
    }finally{this.booting=false;this.resetTimer();this.callback()}
  }
  async explore(id:Place,resume=false,trial=false,sequence=false){
    if(this.booting||this.capture||!available(id))return
    const clean=this.hidden&&sequence&&!!this.excursion?.passage
    this.sound.unlock()
    this.save()
    const ready=await this.boot()
    if(!ready||!this.atlas||!this.scene)return
    this.booting=true;this.progress=54;this.callback()
    try{
      await raf()
      const old=this.excursion
      const tour=new Excursion(this.scene,this.cfg,this.atlas.enter(id),this.ledger)
      tour.sfx=this.sound.cue;tour.sequence=sequence
      if(resume&&this.recent?.id===id)tour.restore(this.recent)
      if(trial)tour.launchTrial()
      this.drop()
      old?.dispose();this.finale?.dispose()
      this.game=tour;this.nearby=undefined
      this.progress=82;this.callback()
      await raf()
      this.prepareFlight();this.hidden=clean;this.render();this.progress=100
      await raf()
      this.error=''
    }catch(reason){
      console.error(reason)
      this.error='未完成巡游载入，请检查画质后重新进入。'
      this.running=false;this.panel=null;this.sound.pause(true)
    }finally{this.booting=false;this.resetTimer();this.save();this.callback()}
  }
  async start(action:'new'|'resume'|'main'|number='new'){
   if(this.booting)return
   if(action==='resume'&&this.lastArea){await this.explore(this.lastArea,true);return}
   this.sound.unlock()
   const ready=await this.boot()
   if(!ready||!this.game||!this.scene)return
   if(this.excursion||this.finale){
     this.save();this.excursion?.dispose();this.finale?.dispose()
     this.game=new Journey(this.scene,this.cfg)
     this.game.sfx=this.sound.cue
   }
   const j=this.game
   if((action==='resume'||action==='main')&&this.saved){if(!j.restore(this.saved))j.begin()}
   else {
    if(this.saved)j.history=loadHistory(this.saved.history)
    if(typeof action==='number')j.jump(action)
    else j.begin()
   }
   this.prepareFlight()
   this.render();this.callback();this.save()
  }
  async chapter(i:number){
    if(this.booting||this.capture)return
    this.sound.cue('flip')
    if(!this.game||!this.running||this.excursion||this.finale||this.activeTier!==this.cfg.tier){await this.start(i);return}
    if(this.game.lens)this.photo()
    this.linkUI(true)
    this.game.jump(i)
    this.chase.reset(this.game,this.aspect)
    this.sound.pause(false)
    this.hidden=false;this.panel=null;this.render();this.resetTimer();this.save()
    this.callback()
  }
  private resetInput(){
    this.drop();this.held.clear();this.resetTime=this.padReset=0
    this.analog={...stationary}
  }
  private linkUI(yes:boolean){this.idle=0;this.flashFrame=yes;this.resetInput()}
  toggleHUD(){
    this.hidden=!this.hidden
    if(this.hidden)this.resetInput()
    this.callback()
  }
  resetTimer(){this.last=performance.now();this.lastFpsTime=this.last;this.steps=0;this.idle=0}
  open(panel:Panel){
    if(this.booting||this.capture)return
    this.sound.cue('flip')
    if(panel!==null){
     this.backPanel=this.panel==='pause'?'pause':null
     this.resetInput()
     this.save()
    }else this.resetTimer()
    this.panel=panel
    this.sound.mute(!this.running||!!panel||this.muted)
    this.sound.pause(!this.running||!!panel)
    this.callback()
  }
  async close(){
    if(this.booting)return
    if(this.panel==='settings'&&this.running&&this.activeTier!==this.cfg.tier){
      await this.boot();if(this.error)return
    }
    const prev=this.backPanel;this.backPanel=null
    this.open(prev)
  }
  back(){
   if(this.game?.lens)this.photo()
   this.save();this.running=false;this.panel=null;this.sound.mute(true);this.sound.pause(true);this.hidden=false;this.callback()
  }
  save=()=>{
    if(!this.game||!this.running||this.booting)return
    if(this.game.save()&&!this.excursion)persist(currentKey,'main')
    this.refreshSaves()
  }
  private refreshSaves(){
    this.saved=safeStorage(savedKey)
    if(this.saved?.version!==2||!Number.isInteger(this.saved?.chapter)||!places[this.saved.chapter])this.saved=null
    this.recent=safeStorage(excursionKey)
    if(!isPlace(this.recent?.id)||this.recent.version!==1||!available(this.recent.id))this.recent=null
    this.latest=safeStorage(currentKey)
  }
  toggleSound(){
    this.sound.unlock()
    this.muted=!this.muted
    if(!this.muted&&this.cfg.volume===0)this.update('volume',.58)
    this.sound.mute(!this.running||!!this.panel||this.muted)
    this.sound.pause(!this.running||!!this.panel)
    this.callback()
  }
  toggleView(){
    if(this.game?.lens){
      if(!this.chase.portrait)return
      this.chase.show=!this.chase.show
      this.callback()
    }else{
      this.update('follow',!this.cfg.follow)
      if(this.running&&!this.panel){
        const touch=window.matchMedia?.('(pointer:coarse)').matches
        const caption=this.cfg.follow?(touch?'跟随凌绡 · 双指调节距离':'跟随凌绡 · 滚轮调整距离'):(touch?'自由镜头 · 点眼睛跟随凌绡':'自由镜头 · 按 X 跟随凌绡')
        this.toast(caption,1700)
      }
    }
    this.wake()
  }
  portrait(){
    if(!this.game?.lens)return
    this.chase.turnPortrait(this.game)
    this.callback()
  }
  starPose(){
    if(!this.game?.lens)return
    this.chase.poseForPhoto()
    this.callback()
  }
  private zoom(delta:number){
    const g=this.game
    if(!g)return
    if(g.lens||!this.cfg.follow||g.waiting||g.cityView||this.excursion?.passage||this.finale?.guided){
      g.zoom(delta)
      return
    }
    this.update('distance',clamp(this.cfg.distance*Math.exp(delta*.00087),nearestView,furthestView))
  }
  photo(){
   const j=this.game
   if(!j||!this.running)return
   this.panel=null
   this.resetInput()
   this.sound.pause(false)
   this.chase.photograph(j,this.aspect)
   this.hidden=false;this.resetTimer();this.callback()
  }
  async captureImage(uhd=false){
    const g=this.game,s=this.scene
    if(!s||!g||this.capture)return
    try{
     this.capture=true;this.callback();await raf()
     const ratio=window.innerWidth/window.innerHeight,long=uhd?3840:Math.max(1600,Math.max(s.width,s.height))
     const size:[number,number]=ratio>=1?[long,Math.round(long/ratio)]:[Math.round(long*ratio),long]
     this.render(size)
     const blob=await new Promise<Blob|null>(ok=>this.canvas.toBlob(ok,'image/png'))
     if(!blob)throw Error('missing pixels')
     const url=URL.createObjectURL(blob)
     const a=document.createElement('a');a.href=url
     a.download='虚假之天-'+this.placeName+'-'+new Date().toISOString().replace(/[.:]/g,'-')+'.png'
     document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
     this.toast('已导出无界面照片  ·  '+size.join(' × '))
    }catch{this.toast('导出未完成，请改用普通尺寸。')}
    finally{this.capture=false;this.render();this.resetTimer();this.callback()}
  }
  async fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{this.toast('浏览器未允许全屏，可使用 F11。')}this.callback()}
  private down=(e:KeyboardEvent)=>{
    if(this.booting||this.capture||(isNav(e)&&/^(Arrow|Home|End|Page|Tab)/.test(e.code))||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return
    if(e.code==='Escape'){
      e.preventDefault()
      if(e.repeat)return
      if(this.panel){void this.close();return}
      if(this.running&&this.game?.lens)this.photo()
      else if(this.running&&this.game?.cityView)this.game.inspect()
      else if(this.running)this.open('pause')
      return
    }
    if(this.panel||e.repeat)return
    if(e.code==='KeyG'){void this.fullscreen();return}
    if(e.code==='KeyV'){this.toggleSound();return}
    if(!this.running){
      if(e.code==='Enter'||e.code==='Space'){e.preventDefault();void this.start(this.canResume?'resume':'new')}
      else if(e.code==='KeyM')this.open('map')
      else if(e.code==='KeyJ')this.open('atlas')
      return
    }
    const j=this.game!
    const code=e.code
    if(code==='Tab'||code==='Space'||code.startsWith('Arrow')||code==='Enter')e.preventDefault()
    this.idle=0
    if(code==='KeyP'){this.photo();return}
    if(code==='KeyX'){this.toggleView();return}
    if(j.lens&&code==='KeyR'){this.portrait();return}
    if(j.lens&&code==='KeyE'){this.starPose();return}
    if(code==='KeyH'){this.toggleHUD();return}
    if(code==='KeyM'||code==='Tab'){if(j.lens)this.photo();this.open('map');return}
    if(code==='KeyJ'){if(j.lens)this.photo();this.open('atlas');return}
    if(code==='KeyK'){this.open('keys');return}
    if(j.lens&&code==='Enter'){void this.captureImage();return}
    if(!j.lens){
      if(code==='KeyF'){j.toggleGuide();return}
      if(code==='KeyE'||code==='Enter'){this.action();return}
      if(code==='KeyT'&&this.excursion){
        const x=this.excursion
        if(x.trial)x.endTrial()
        else x.launchTrial()
        this.callback();return
      }
      if(code==='KeyR'){this.resetTime=performance.now();j.resetView();return}
      if(code==='KeyO'){void this.chapter(4);return}
      if(j.waiting&&(code==='KeyA'||code==='ArrowLeft'||code==='Digit1')){j.snap(1);return}
      if(j.waiting&&(code==='KeyD'||code==='ArrowRight'||code==='Digit2')){j.snap(-1);return}
      if(j.waiting&&code==='Space'){j.lock();return}
      if(code==='KeyB'&&(j.nearCity||j.cityView)){j.inspect();return}
    }
    this.held.add(code)
  }
  private up=(e:KeyboardEvent)=>{this.held.delete(e.code);if(e.code==='KeyR')this.resetTime=0}
  private press=(e:PointerEvent)=>{
   if(!this.game||this.panel||!this.running||this.capture)return
   const j=this.game
   this.idle=0
   if(e.button>1)return
   if(e.pointerType==='touch'){
    this.touches.set(e.pointerId,[e.clientX,e.clientY])
    this.canvas.setPointerCapture(e.pointerId)
    if(this.touches.size===2){
     const [a,b]=Array.from(this.touches.values())
     this.pinchLength=Math.hypot(a[0]-b[0],a[1]-b[1])
     if(this.drag)this.drag.dist=100
     return
    }
   }
   if(this.drag)return
   this.canvas.setPointerCapture(e.pointerId)
   const turn=j.waiting&&!j.lens
   this.drag={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,turn,dist:0}
   if(turn)j.startDrag()
  }
  private dragging=(e:PointerEvent)=>{
   if(!this.game||this.panel)return
   this.wake()
   if(this.touches.has(e.pointerId)){
     this.touches.set(e.pointerId,[e.clientX,e.clientY])
     if(this.touches.size>=2){
        const [a,b]=Array.from(this.touches.values())
        const distance=Math.hypot(a[0]-b[0],a[1]-b[1])
        this.zoom((this.pinchLength-distance)*5)
        this.pinchLength=distance
        return
     }
   }
   const drag=this.drag
   if(!drag||e.pointerId!==drag.id)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.dist+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY
   if(drag.turn)this.game.rotate(-dx*120/Math.min(innerWidth,720))
   else this.chase.pan(this.game,dx,dy)
  }
  private release=(e:PointerEvent)=>{
   if(this.touches.size>=2){this.drop();return}
   this.touches.delete(e.pointerId)
   if(!this.drag||!this.game||e.pointerId!==this.drag.id)return
   const drag=this.drag
   if(drag.turn)this.game.grabEnd(drag.dist>6)
   else if(drag.dist<5&&performance.now()-drag.t<400){
     const j=this.game
     if(j.lens)return this.drop()
     if(this.excursion||this.finale)return this.drop()
     if(j.atSea){
       const u=e.clientX/innerWidth,v=e.clientY/innerHeight
       if(v>.54&&u>.42)j.touchWater((u-.5)*8,-.6-4*(1.-v))
       else j.act()
     }else if(this.topAction)this.action()
   }
   this.drop()
  }
  private drop=()=>{
   if(this.drag?.turn)this.game?.grabEnd(false)
   if(this.drag&&this.canvas.hasPointerCapture(this.drag.id))this.canvas.releasePointerCapture(this.drag.id)
   this.drag=null
   for(const id of this.touches.keys())if(this.canvas.hasPointerCapture(id))this.canvas.releasePointerCapture(id)
   this.touches.clear()
  }
  wake(){this.idle=0}
  steer(ahead:number,strafe:number){this.analog.ahead=ahead;this.analog.strafe=strafe;this.wake()}
  hold(code:string,down:boolean){if(down)this.held.add(code);else this.held.delete(code)}
  private wheel=(e:WheelEvent)=>{if(this.game&&this.running&&!this.panel){e.preventDefault();this.zoom(e.deltaY)}}
  private visibility=()=>{if(document.hidden)this.blur();this.resetTimer()}
  private blur=()=>{this.drop();this.held.clear();this.resetTime=0;if(this.running&&!this.panel&&!this.booting&&!this.capture)this.open('pause')}
  private resized=()=>{this.flashFrame=true}
  private lost=(e:Event)=>{e.preventDefault();this.save();this.blocked=true;this.error='显示设备正在恢复，航程已保存。';this.sound.mute(true);this.callback()}
  private contextBack=()=>{this.blocked=false;this.error='';this.resetTimer();this.flashFrame=true;if(this.running&&this.game)this.open('pause');else this.callback()}
  private controls():Controls{
    const a=this.held
    const g=(k:string)=>Number(a.has(k))
    const c:Controls={ahead:g('KeyW')-g('KeyS'),strafe:g('KeyD')-g('KeyA'),rise:g('Space')-g('KeyC'),boost:!!(g('ShiftLeft')||g('ShiftRight')),slow:!!(g('KeyQ')||g('KeyZ')),turn:g('ArrowRight')-g('ArrowLeft'),pitch:g('ArrowDown')-g('ArrowUp')}
    const pad=navigator.getGamepads?.()?.find(p=>p?.connected)
    if(pad){
     const dead=(v:number)=>Math.abs(v)>.15?v:0
     const buttons=pad.buttons.map(b=>b.pressed)
     const pressed=(i:number)=>buttons[i]&&!this.prevButtons[i]
     const dx=dead(pad.axes[0]||0),dy=dead(pad.axes[1]||0)
     if(!dx&&!dy)this.waitForNeutral=false
     if(!this.waitForNeutral||this.game?.waiting||this.game?.lens){
       c.ahead-=dy;c.strafe+=dx
     }
     c.turn+=dead(pad.axes[2]||0);c.pitch+=dead(pad.axes[3]||0)
     c.rise+=Number(!!buttons[5])-Number(!!buttons[4]);c.boost||=!!buttons[7]
     if(!this.game?.lens){
       if(this.game?.waiting){
        this.waitForNeutral=!!(dx||dy)
        if(c.strafe>0)this.game.snap(-1)
        if(c.strafe<0)this.game.snap(1)
        c.strafe=c.ahead=c.rise=0
       }
       if(pressed(3))this.game?.toggleGuide()
       if(pressed(0))this.action()
       if(pressed(11)){this.game?.resetView();this.padReset=performance.now()}
       if(buttons[11]&&this.padReset>0&&performance.now()-this.padReset>1100){this.game?.emergency();this.padReset=0}
     }
     if(pressed(1))this.toggleView()
     if(this.game?.lens&&pressed(11))this.portrait()
     if(this.game?.lens&&pressed(0))this.starPose()
     if(pressed(2))this.photo()
     if(pressed(9))this.open('pause')
     this.prevButtons=buttons
    }else{this.prevButtons=[];this.waitForNeutral=false}
    c.ahead+=this.analog.ahead;c.strafe+=this.analog.strafe
    return c
  }
  private loop=(time:number)=>{
    if(!this.active)return
    this.frameID=requestAnimationFrame(this.loop)
    if(this.blocked||!this.running||!this.scene||this.booting||this.capture||!this.game||document.hidden)return
    if(this.panel){
      const pad=navigator.getGamepads?.()?.find(p=>p?.connected)
      if(pad){
        const buttons=pad.buttons.map(b=>b.pressed)
        if((buttons[9]&&!this.prevButtons[9])||(buttons[1]&&!this.prevButtons[1]))void this.close()
        this.prevButtons=buttons
      }
      if(this.flashFrame){this.flashFrame=false;this.render()}return}
    const delta=Math.min(.48,Math.max(0,(time-this.last)/1000))
    this.last=time;this.delta=delta;this.idle+=delta
    if(time-this.lastFpsTime>1200){this.fps=Math.round(this.steps*1000/(time-this.lastFpsTime));this.lastFpsTime=time;this.steps=0}
    this.steps++
    const g=this.game,c=this.controls()
    if(this.panel)return
    if(this.resetTime>0&&time-this.resetTime>1100){g.emergency();this.resetTime=0}
    // A long frame must not translate one short press into half a second
    // of pilot input. Guided playback retains its original timing.
    const manual=g.lens||!this.excursion?.trial&&(!g.guided&&!g.navigating||c.ahead||c.strafe||c.rise)
    const elapsed=this.cfg.follow&&manual?Math.min(.15,delta):delta
    const count=clamp(Math.ceil(elapsed*60),1,29)
    const dt=elapsed/count
    for(let i=0;i<count&&dt>0;i++){
      if(!this.chase.moveLens(g,c,dt))g.tick(dt,c)
      this.chase.step(g,c,dt,this.aspect)
    }
    const transfer=this.excursion?.passage
    if(transfer?.complete){
      if(transfer.to==='home'){
         if(this.ledger.complete)void this.encore()
         else {
           const x=this.excursion!
           x.dispose();x.sequence=false
           this.open('atlas')
         }
      }else void this.explore(transfer.to,false,false,true)
      return
    }
    this.sound.update(g,this.muted)
    try{this.render()}catch(e){console.error(e);this.error='画面异常，已保存当前位置。请尝试轻量画质。';this.open('settings')}
    if(time-this.refreshUI>65){this.refreshUI=time;this.callback()}
  }
  private render(size?:[number,number]){
    if(!this.scene||!this.game||this.blocked)return
    const g=this.game,s=this.scene
    const frame=g.view
    const aspect=size?size[0]/size[1]:this.aspect
    frame.pose=this.chase.shot(g,frame.pose,aspect)
    const eye=frame.pose.p
    this.instrument?.update(g.clock,eye,g.trail,g.cityView)
    s.r.toneMappingExposure=g.exposure
    const x=this.excursion
    let visit:Visit|undefined
    this.nearby=undefined
    if(this.finale)this.finale.draw(eye)
    else if(x){const data=x.prepare(true,eye);if(!x.passage)visit=data}
    else if(!g.guided&&this.atlas){
      const id=closestStop(g.cam.p)
      if(id&&available(id)){
         const linked=this.atlas.enter(id)
         this.nearby=id
         visit={id,realm:linked.realm,time:g.clock,step:this.delta,reaction:-1,found:this.ledger.tokens.includes(id)}
      }
    }
    if(this.nearby){
      const site=regions[this.nearby],r=site.frame.origin.distanceTo(g.cam.p)
      frame.night+=(site.night-frame.night)*(1-smooth(site.range*.56,site.range,r))
    }
    s.render(frame,this.cfg,size,visit,this.chase)
    this.aim.copy(g.target).sub(eye).project(s.camera)
  }
  dispose(){
   this.active=false
   this.save();cancelAnimationFrame(this.frameID)
   this.sound.close()
   this.excursion?.dispose();this.finale?.dispose();this.atlas?.dispose()
   this.scene?.dispose()
   window.removeEventListener('keydown',this.down);window.removeEventListener('keyup',this.up)
   window.removeEventListener('blur',this.blur);window.removeEventListener('pagehide',this.save)
   window.removeEventListener('resize',this.resized);document.removeEventListener('visibilitychange',this.visibility)
   this.canvas.removeEventListener('pointerdown',this.press);this.canvas.removeEventListener('pointerup',this.release)
   this.canvas.removeEventListener('pointermove',this.dragging);this.canvas.removeEventListener('pointercancel',this.drop)
   this.canvas.removeEventListener('wheel',this.wheel)
   this.canvas.removeEventListener('webglcontextlost',this.lost);this.canvas.removeEventListener('webglcontextrestored',this.contextBack)
  }
}
