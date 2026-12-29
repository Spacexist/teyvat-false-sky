import * as T from 'three'
import {V} from '../flight/world'
import {gateMesh} from './shellGate'
import {starLamps} from './shellLamps'
import type {GateUniforms} from './shellMetal'

export function createShell(low:boolean,noise?:T.Data3DTexture){
  const root=new T.Group()
  const u:GateUniforms={
    densityTex:{value:noise??null},eye:{value:new V()},timer:{value:0},
    opened:{value:0},pressed:{value:0},cover:{value:0}
  }
  const iris=gateMesh(low,u),lights=starLamps(low,u)
  root.add(iris,lights.root)
  let previous=-1
  return {root,update(t:number,open:number,camera:V,covered:number,pressure:number){
    const distance=camera.length()
    root.visible=distance<2450
    u.eye.value.copy(camera)
    u.timer.value=t
    u.opened.value=open
    u.pressed.value=pressure
    // Damp the inspection lever at game speed, but snap it after a teleport.
    const dt=t-previous
    const k=previous<0||dt<=0||dt>.5?1:1-Math.exp(-11*dt)
    u.cover.value+=(covered-u.cover.value)*k
    previous=t
    iris.visible=open>0||distance<198
    lights.update(camera)
  }}
}
