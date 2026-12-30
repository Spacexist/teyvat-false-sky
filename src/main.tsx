import { useEffect, useRef, useState, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import { Engine } from './flight/engine'
import { Title, Modal, Loading } from './ui/shell'
import { Flight } from './ui/flight'
import './style.css'

function App(){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [e,set]=useState<Engine|null>(null)
  const [,refresh]=useReducer((n:number)=>n+1,0)
  useEffect(()=>{
    const engine=new Engine(canvas.current!)
    engine.callback=refresh
    if(import.meta.env.DEV)Object.assign(window,{__sky:engine})
    set(engine)
    return ()=>{engine.callback=()=>{}; engine.dispose()}
  },[])
  useEffect(()=>{
    const listener=(ev:MouseEvent)=>{
      if (ev.detail>0 && ev.target instanceof Element)ev.target.closest('button')?.blur()
    }
    document.addEventListener('click',listener)
    return ()=>document.removeEventListener('click',listener)
  },[])
  return <main className={[(e?.cfg.contrast?'contrast-ui':''),(e?.cfg.calm?'still':''),e?.running?'ingame':'menu',e?.chase.visible&&!e.game?.lens?'following':''].join(' ')}>
    <canvas ref={canvas} aria-label="虚假之天，三维飞行画面" className="viewport" />
    {e&&<>
      {!e.running&&<Title e={e}/>}
      {e.running&&e.game&&!e.panel&&!e.booting&&<Flight e={e} j={e.game}/>}
      {e.panel&&!e.booting&&<Modal e={e} current={e.panel}/>}
      {e.booting&&<Loading e={e}/>}
      <div className="notice" aria-live="polite" role="status">{(e.toastText||e.error)&&<span>{e.error||e.toastText}</span>}</div>
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
