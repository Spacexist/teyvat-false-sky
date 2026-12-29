import * as T from 'three'
import {type Place,stops,regions,Itinerary} from './chart'
import type {Realm,RealmFactory} from './types'
import {safeStorage,persist} from '../flight/journey'

const factories=import.meta.glob<Record<string,RealmFactory>>('./{whale,rain,lantern,ice,sand,loom}.ts',{eager:true})

export const sites={
 whale:{name:'雾鲸渡',word:'鲸',num:'01',act:'唤鲸',line:'风里有两声心跳。一声在近处，一声隔着云。',echo:'幼鲸认出了那段回音。',token:'鲸歌',tone:'#80eaff',color:0x53e9ff,time:12,theme:'flight'},
 rain:{name:'倒雨花庭',word:'花',num:'02',act:'唤醒花树',line:'落在池心的雨，正一滴一滴爬回树梢。',echo:'第一朵花，在水面上开了。',token:'花露',tone:'#ffbdda',color:0xff75b6,time:11,theme:'petals'},
 lantern:{name:'万灯川',word:'灯',num:'03',act:'放飞河灯',line:'有人把月亮留在河里，等一尾金鲤跃过桥头。',echo:'这一夜，满城灯火都长出了鳞片。',token:'鲤灯',tone:'#ffcf7d',color:0xffad33,time:16,theme:'river'},
 ice:{name:'弦冰海',word:'雪',num:'04',act:'叩响冰弦',line:'冰山记得海冻结前，最后一道浪的声音。',echo:'听，浪潮又开始呼吸了。',token:'冰弦',tone:'#9efcea',color:0x61f9da,time:14,theme:'petals'},
 sand:{name:'日沉沙宫',word:'沙',num:'05',act:'倒转流沙',line:'当沙粒回到高处，日影也会循着旧路走。',echo:'群沙之间，旧日的光又亮了一次。',token:'时砂',tone:'#ffc693',color:0xff8749,time:13,theme:'river'},
 loom:{name:'星织机',word:'织',num:'06',act:'牵引星丝',line:'天幕上的每一颗星，都有一根看不见的线。',echo:'线的另一端，是一片熟悉的海。',token:'星丝',tone:'#dac4ff',color:0xb487ff,time:14,theme:'flight'}
} as const
export function isPlace(value:unknown):value is Place{return typeof value==='string'&&stops.includes(value as Place)}
export function available(id:Place){return typeof factories['./'+id+'.ts']?.['create'+id[0].toUpperCase()+id.slice(1)]==='function'}

export const ledgerKey='firmament-keepsakes-v1'
export const excursionKey='firmament-excursion-v1'
export const currentKey='firmament-current-v1'
type RecordBook=Partial<Record<Place,number>>
export class Ledger{
  tokens:Place[]=[]
  scores:RecordBook={}
  constructor(){
   const raw=safeStorage(ledgerKey)
   if(Array.isArray(raw?.tokens))this.tokens=Array.from(new Set<Place>(raw.tokens.filter(isPlace)))
   if(raw?.scores)for(const key of stops)if(Number.isFinite(raw.scores[key])&&raw.scores[key]>0)this.scores[key]=raw.scores[key]
  }
  get complete(){return this.tokens.length===stops.length}
  award(id:Place){
   if(this.tokens.includes(id))return false
   this.tokens.push(id);this.write();return true
  }
  record(id:Place,t:number){
    const rounded=Math.round(t*1000)/1000
    if(rounded<=0||!Number.isFinite(rounded)||(this.scores[id]??Infinity)<=rounded)return false
    this.scores[id]=rounded;this.write();return true
  }
  private write(){persist(ledgerKey,{tokens:this.tokens,scores:this.scores})}
}
export function releaseTree(node:T.Object3D){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>()
 node.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points||o instanceof T.Sprite){
     if(!(o instanceof T.Sprite))geometries.add(o.geometry)
     for(const m of (Array.isArray(o.material)?o.material:[o.material])){
       materials.add(m)
       for(const v of Object.values(m))if(v instanceof T.Texture&&!v.isRenderTargetTexture)textures.add(v)
       if(m instanceof T.ShaderMaterial)for(const {value} of Object.values(m.uniforms))if(value instanceof T.Texture&&!value.isRenderTargetTexture)textures.add(value)
     }
     if(o instanceof T.InstancedMesh)o.dispose()
   }
 })
 node.removeFromParent()
 for(const item of [...geometries,...materials,...textures])item.dispose()
}
export type Habitat={realm:Realm;guide:Itinerary;id:Place}
export class Atlas{
  readonly cache=new Map<Place,Habitat>()
  constructor(readonly low:boolean){}
  enter(id:Place):Habitat{
    const active=this.cache.get(id)
    if(active){
      this.cache.delete(id);this.cache.set(id,active)
      return active
    }
    const build=factories['./'+id+'.ts']?.['create'+id[0].toUpperCase()+id.slice(1)]
    if(!build)throw Error('Unknown flight area '+id)
    const realm=build(this.low)
    const room={realm,id,guide:new Itinerary(realm.route,regions[id].frame)}
    this.cache.set(id,room)
    while(this.cache.size>(this.low?1:2)){
      const obsolete=this.cache.values().next().value!
      this.cache.delete(obsolete.id)
      obsolete.realm.dispose?.()
      releaseTree(obsolete.realm.root)
    }
    return room
  }
  dispose(){
    for(const {realm} of this.cache.values()){realm.dispose?.();releaseTree(realm.root)}
    this.cache.clear()
  }
}
