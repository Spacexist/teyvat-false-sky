import type { ReactNode } from 'react'
import { Icon, type Glyph } from './glyphs'
import type { Engine } from '../flight/engine'

export type EProps={e:Engine}
export function Orb({icon,hint,on,size=20}:{icon:Glyph;hint:string;on:()=>void;size?:number}){
  return <button className="orb" title={hint} aria-label={hint} onClick={on}><Icon name={icon} size={size}/></button>
}
export function ViewButton({e}:EProps){
 const lens=!!e.game?.lens
 const on=lens?e.chase.show:e.cfg.follow
 const hint=lens?(on?'隐藏人物':'显示人物'):(on?'切到自由镜头':'跟随凌绡')
 return <button className="orb view-button" onClick={()=>e.toggleView()} title={hint+' · X'}
   aria-label={hint+' · X'} aria-pressed={on}><Icon name={on?'wings':'eye'} size={22}/></button>
}
export function AudioButton({e}:EProps){return <Orb icon={e.muted?'quiet':'sound'} hint={e.muted?'恢复声音 · V':'静音 · V'} on={()=>e.toggleSound()}/>}
export function FullButton({e}:EProps){
  return <Orb icon={document.fullscreenElement?'small':'full'} hint={document.fullscreenElement?'退出全屏 · G':'全屏 · G'} on={()=>void e.fullscreen()}/>
}
export function Slim({on,icon,k,children,desc,disabled=false}:{on:()=>void; icon?:Glyph;k?:string;children:ReactNode;desc?:string;disabled?:boolean}){
  return <button className="slim" onClick={on} aria-label={desc} title={desc} disabled={disabled}>
    {icon&&<Icon name={icon} size={19}/>}{k&&<kbd>{k}</kbd>}<span>{children}</span>
  </button>
}
export function Jewel({on,children,icon='star',disabled=false}:{on:()=>void;children:ReactNode;icon?:Glyph;disabled?:boolean}){
  return <button className="jewel" onClick={on} disabled={disabled}>
    <i/><Icon name={icon} size={16}/><span>{children}</span><Icon name="star" size={12}/><i/>
  </button>
}
export function overline(text:string){return <div className="overline" aria-hidden="true"><span/>{text}<span/></div>}
export function Slider({label,val,min=0,max=1,step=.01,on,unit}:{label:string;val:number;min?:number;max?:number;step?:number;on:(x:number)=>void;unit?:string}){
  const width=100*(val-min)/(max-min)
  return <label className="control range">
    <span>{label}</span><input type="range" min={min} max={max} step={step} value={val} onChange={ev=>on(+ev.currentTarget.value)}
       style={{background:'linear-gradient(90deg,#e8c888 0%,#e8c888 '+width+'%, #546683 '+width+'%,#546683 100%)'}}/>
    <output>{unit||Math.round(100*val)+'%'}</output>
  </label>
}
export function seconds(n:number){
  if(!Number.isFinite(n))return '0 秒'
  return n<60?n.toFixed(2)+' 秒':Math.floor(n/60)+' 分 '+Math.floor(n%60)+' 秒'
}
