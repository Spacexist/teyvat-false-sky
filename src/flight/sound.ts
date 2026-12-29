import surf from '../assets/sea.mp3?inline'
import wind from '../assets/cloud.mp3?inline'
import finale from '../assets/home.mp3?inline'
import type {Journey,Cue} from './journey'
import {clamp,isle,city,smooth,roof,when} from './world'

type Stem={gain:GainNode,source:AudioBufferSourceNode|null,buffer?:AudioBuffer}
export class Soundstage {
 private ctx?:AudioContext
 private out?:GainNode
 private birds?:AudioBuffer
 private body?:AudioBuffer
 private sea?:Stem
 private air?:Stem
 private returnMusic?:Stem
 private delayedPause?:ReturnType<typeof setTimeout>
 private lastTone=-99
 private max=0
 private last=0
 private lastReturn=false
 private soundCache=new Map<string,Promise<AudioBuffer>>()
 ready=false
 failed=false
 unlock(){
  if(this.ctx){if(this.ctx.state==='suspended')void this.ctx.resume();return}
  try{
   const c=this.ctx=new AudioContext({latencyHint:'interactive'})
   void c.resume().catch(()=>{})
   this.out=c.createGain()
   this.out.gain.value=0
   const comp=c.createDynamicsCompressor()
   comp.threshold.value=-11;comp.knee.value=7;comp.ratio.value=4;comp.attack.value=.005;comp.release.value=.22
   this.out.connect(comp).connect(c.destination)
   const make=(url:string,loop:boolean):Stem=>{
    const gain=c.createGain();gain.gain.value=0;gain.connect(this.out!)
    const stem:Stem={gain,source:null}
    const decoded=fetch(url).then(x=>x.arrayBuffer()).then(b=>c.decodeAudioData(b))
    this.soundCache.set(url,decoded)
    decoded.then(buf=>{
      stem.buffer=buf
      if(loop){
        // Equal-power overlap of the recorded edge. The untouched centre is the loop body.
        const splice=Math.floor(.65*buf.sampleRate)
        const out=c.createBuffer(buf.numberOfChannels,buf.length-splice,buf.sampleRate)
        for(let ch=0;ch<buf.numberOfChannels;ch++){
          const input=buf.getChannelData(ch),chan=out.getChannelData(ch)
          chan.set(input.subarray(0,chan.length))
          for(let i=0;i<splice;i++)chan[i]=chan[i]*Math.sin(i/splice*1.5708)+input[chan.length+i]*Math.cos(i/splice*1.5708)
        }
        stem.buffer=out
        this.play(stem,true)
      }
      this.ready=true
    }).catch(()=>{this.failed=true})
    return stem
   }
   this.sea=make(surf,true);this.air=make(wind,true);this.returnMusic=make(finale,false)
   const b=this.body=c.createBuffer(1,c.sampleRate*2,c.sampleRate),samples=b.getChannelData(0)
   let v=0
   for(let i=0;i<samples.length;i++){const n=Math.random()*2-1;v=.88*v+.12*n;samples[i]=n*.54+v*.46}
  }catch{this.failed=true}
 }
 private play(stem:Stem,loop:boolean){
  if(!this.ctx||!stem.buffer)return
  const s=this.ctx.createBufferSource()
  s.buffer=stem.buffer;s.loop=loop;s.connect(stem.gain)
  s.onended=()=>{if(stem.source===s)stem.source=null;s.disconnect()}
  s.start();stem.source=s
 }
 private hit(freq:number,amp:number,len:number,start=0,pan=0,friction=false){
  const ctx=this.ctx
  if(!ctx||!this.out||!this.body)return
  const t=ctx.currentTime+start
  const gain=ctx.createGain(),p=ctx.createStereoPanner()
  const f=ctx.createBiquadFilter();f.type=friction?'bandpass':'lowpass';f.frequency.value=freq;f.Q.value=friction?1.7:.68
  const s=friction?ctx.createBufferSource():ctx.createOscillator()
  if(s instanceof AudioBufferSourceNode){s.buffer=this.body;s.loop=true}
  else{s.type='sine';s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(freq*.973,t+len)}
  p.pan.value=pan
  gain.gain.setValueAtTime(.00001,t)
  gain.gain.linearRampToValueAtTime(amp,t+Math.min(.008,len*.18))
  gain.gain.exponentialRampToValueAtTime(.00001,t+len)
  s.connect(f).connect(gain).connect(p).connect(this.out)
  s.start(t);s.stop(t+len+.01)
  s.onended=()=>{s.disconnect();gain.disconnect();f.disconnect();p.disconnect()}
 }
 cue=(event:Cue)=>{
   if(!this.ctx)return
   switch(event){
    case 'first':
    case 'click':
    case 'lock':
    case 'approach':{
       if(this.ctx.currentTime-this.lastTone<.038&&event==='click')break
       const a=event==='lock'?1:event==='first'?.72:.48
       this.lastTone=this.ctx.currentTime
       this.hit(2800,.71*a,.092,0,-.21,true);this.hit(248,.194*a,.27)
       this.hit(2114,.044*a,.54);this.hit(916,.043*a,.33,.013)
       if(event==='lock'){this.hit(123,.25,.39,.177,.29);this.hit(1810,.82,.205,.168,.4,true);this.hit(549,.044,.74,.19,.4)}
       break
    }
    case 'release':
     for(let i=0;i<3;i++){this.hit(1340+i*290,.88,.22,i*.173,i*.63-.64,true);this.hit(174+i*21,.134,.2,.016+i*.173,i*.51-.6)}
     this.hit(384,.42,1.81,.12,0,true);this.hit(71,.256,1.81,.14);break
    case 'cross':this.hit(88,.16,1.08);this.hit(48,.19,1.9);break
    case 'splash':this.hit(2260,.32,.67,.03,-.33,true);this.hit(730,.31,.81,.11,.27,true);break
    case 'chime':
    case 'light':
    case 'scope':
    case 'title':{
     const base=event==='chime'?287:783
     for(const [ratio,gain,len] of [[1,.116,4],[2.021,.051,3.19],[2.73,.029,2.11],[4.19,.012,1.1]])this.hit(base*ratio,gain,len,.006,0)
     break
    }
    case 'flip':this.hit(3180,.28,.11,.006,.22,true);this.hit(1680,.052,.25,.052,-.1);break
   }
 }
 pause(freeze:boolean){
   clearTimeout(this.delayedPause)
   const ctx=this.ctx
   if(!ctx||ctx.state==='closed')return
   if(freeze){
      this.delayedPause=setTimeout(()=>{if(ctx.state==='running')void ctx.suspend().catch(()=>{})},170)
   }else if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
 }
 mute(value:boolean){
   if(!this.ctx||!this.out)return
   this.out.gain.setTargetAtTime(value?0:this.max,this.ctx.currentTime,.033)
 }
 update(j:Journey,paused:boolean){
   if(!this.ctx||!this.out||!this.sea||!this.air||!this.returnMusic)return
   const t=this.ctx.currentTime
   const master=paused?0:j.cfg.volume
   this.max=master
   this.out.gain.setTargetAtTime(master,t,.06)
   const h=j.height
   const zone=1-smooth(roof-4,roof+.9,h)
   const water=1-smooth(0,500,h)
   const waterfall=1-smooth(45,650,j.cam.p.distanceTo(isle.toWorld(-509,-50,0)))
   const cityAir=1-smooth(15,68,city.toLocal(j.cam.p).length())
   const gust=.17+.24*smooth(9,640,h)+.21*smooth(0,55,j.speed)
   this.sea.gain.gain.setTargetAtTime(clamp(water*1.65+waterfall*1.74,0,2),t,.315)
   this.air.gain.gain.setTargetAtTime((gust+waterfall*.23)*zone+cityAir*.096,t,.087)
   if(this.air.source)this.air.source.playbackRate.setTargetAtTime(.94+.13*waterfall+.06*smooth(0,290,j.speed),t,.34)
   const close=j.arrived||(j.choice!==0&&j.story>=575)
   if(close&&!this.lastReturn&&this.returnMusic.buffer){
      this.returnMusic.source?.stop();this.play(this.returnMusic,false);this.lastReturn=true
   }
   if(!close)this.lastReturn=false
   this.returnMusic.gain.gain.setTargetAtTime(close?j.cfg.music:0,t,.61)
   this.last=t
 }
 close(){clearTimeout(this.delayedPause);if(this.ctx)void this.ctx.close()}
}
