import type { CSSProperties,ReactNode } from 'react'
export type Glyph = 'sound'|'quiet'|'settings'|'map'|'close'|'enter'|'photo'|'book'|'heaven'|'lamp'|'play'|'stop'|'star'|'back'|'sun'|'restart'|'bell'|'flower'|'full'|'small'|'lens'|'save'|'arrow'|'home'|'check'|'compass'|'next'|'eye'|'eyeOff'|'wings'|'portrait'|'grid'
const paths:Record<Glyph,ReactNode>={
  sound:<><path d="M3 10h4l5-4v12l-5-4H3Z" fill="currentColor" strokeWidth=".8"/><path d="M15.2 8.55c1.8 2.2 1.8 4.7 0 7M18.3 5.5c3.7 4.2 3.7 8.8 0 13"/></>,
  quiet:<><path d="M3 10h4l5-4v12l-5-4H3Z" fill="currentColor" strokeWidth=".8"/><path d="m16 10 5 5m0-5-5 5"/></>,
  settings:<><path d="M10 3.9 10.7 2h2.6l.7 1.9L16 5l2.1-.45 1.6 1.6L19 8.2l1.15 2L22 11v2l-1.85.75L19 15.8l.7 2.05-1.6 1.6L16 19l-2 1.1-.7 1.9h-2.6l-.7-1.9L8 19l-2.1.45-1.6-1.6.7-2.05-1.15-2L2 13v-2l1.85-.8L5 8.2l-.7-2.05 1.6-1.6L8 5Z"/><circle cx="12" cy="12" r="3.4"/></>,
  map:<><path d="m2.5 5.5 6-2.5 7 2.5 6-2.5v15.5l-6 2.5-7-2.5-6 2.5Zm6-2.5v15.5m7-13V21"/><path d="m6 14 5-5 3 4 4-5" strokeDasharray="1 2.5"/></>,
  compass:<><circle cx="12" cy="12" r="9"/><path d="m16.8 7.2-3 6.6-6.6 3 3-6.6zM12 1v3m0 16v3M1 12h3m16 0h3"/><path fill="currentColor" d="M16.8 7.2 13 13l-2-2z"/></>,
  close:<path d="M5 5l14 14M5 19 19 5"/>,
  photo:<><path d="M3 7h4l2-3h6l2 3h4q1 0 1 1v11H2V8q0-1 1-1Z"/><circle cx="12" cy="12.7" r="4"/><path d="M18.5 9v.1"/></>,
  enter:<path d="M2 12h18m-6-6 6 6-6 6"/>,
  book:<><path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14M5 9l4 .5M5 12l4 .5m6-3L19 9m-4 3.5 4-.5"/></>,
  heaven:<><circle cx="12" cy="12" r="8"/><path d="M4 11Q0 14 1 16C3 20 25 9 23 7q0-1-3-.8M11 2v3m8 13v3"/></>,
  lamp:<path d="M4 20h16M6 19 5 9h14l-1 10M5 9l4-4h6l4 4M9 5c-1-4 7-4 6 0m-3 6v5m-2-2.5h4"/>,
  play:<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>,
  stop:<><path d="M8 6v12m8-12v12" strokeWidth="3"/></>,
  star:<path d="M12 1C10.8 9.2 9.2 10.8 1 12c8.2 1.2 9.8 2.8 11 11 1.2-8.2 2.8-9.8 11-11C14.8 10.8 13.2 9.2 12 1Z" fill="currentColor" stroke="none"/>,
  back:<path d="M21 12H3l7-7m-7 7 7 7"/>,
  sun:<><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,
  restart:<><path d="M4 5v6h6M4 11a8 8 0 1 1 1 6"/></>,
  bell:<><path d="M5 18c3-4 0-12 7-12s4 8 7 12ZM10 21h4M12 3v3"/></>,
  flower:<><circle cx="12" cy="12" r="2.1"/>{[0,72,144,216,288].map(a=><path key={a} transform={'rotate('+a+' 12 12)'} d="M10 10Q6 5 12 2q6 3 2 8"/>)}</>,
  full:<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>,
  small:<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>,
  lens:<><circle cx="9" cy="9" r="6.5"/><path d="m14 14 7.5 7.5"/></>,
  save:<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>,
  arrow:<path d="M1 12h21m-6-6 6 6-6 6M5 8l4 4-4 4"/>,
  home:<path d="M2 11 12 3l10 8m-17-2v12h14V9m-9 12v-7h4v7"/>,
  check:<path d="m4 12 5 5L20 6" strokeWidth="2"/>,
  next:<path d="m8 5 7 7-7 7"/>,
  wings:<><path d="M9.7 11.2C7.8 8.8 5 8 1.2 5.6c.4 3.4 2.4 6 5 6.6l-2.5.2c1.4 2.2 3.1 3.2 5.9 3.1m4.7-4.3c1.9-2.4 4.7-3.2 8.5-5.6-.4 3.4-2.4 6-5 6.6l2.5.2c-1.4 2.2-3.1 3.2-5.9 3.1"/><path d="m12 10.6 2.5 3.6L12 19l-2.5-4.8z"/><circle cx="12" cy="6" r="1.55"/></>,
  portrait:<><path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4"/><circle cx="12" cy="10" r="3.2"/><path d="M6.5 18c.9-5.5 10.1-5.5 11 0"/></>,
  grid:<path d="M8.5 3v18m7-18v18M3 8.5h18m-18 7h18"/>,
  eyeOff:<><path d="M3 3l18 18M9 5.65Q16 3.6 22 12q-1.4 2.2-3.4 4M5 8Q3 10 2 12q6.3 9.1 14.4 5.5M8.75 10.9A3.4 3.4 0 0 0 13 15.25"/></>,
  eye:<><path d="M2 12Q12-2 22 12 12 26 2 12Z"/><circle cx="12" cy="12" r="3.4"/></>
}
export function Icon({name,size=20,className='',style}:{name:Glyph,size?:number,className?:string,style?:CSSProperties}){
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>{paths[name]}</svg>
}
export function Compass({size=46}:{size?:number}){
 return <svg aria-hidden="true" viewBox="0 0 90 90" width={size} height={size} fill="none" stroke="currentColor">
 <g opacity=".8"><circle cx="45" cy="45" r="31" strokeWidth=".84" strokeDasharray="24 4 16 6"/>
 <path d="M12 45a33 33 0 0 1 58-21m8 21A33 33 0 0 1 19 65M19 19l52 52m-52 0 52-52" strokeWidth=".75"/>
 <circle cx="45" cy="45" r="20" strokeWidth=".63"/><circle cx="45" cy="45" r="34" strokeDasharray="1 5"/></g>
 <path d="M45 4C40 38 38 41 4 45c34 5 36 7 41 41 4-34 7-36 41-41C52 41 49 38 45 4Z" fill="currentColor"/>
 <path d="m45 31 7 14-7 14-7-14Z" fill="#243a53" stroke="none"/>
 </svg>
}
export function Divider(){return <span className="divider"><span/><Icon name="star" size={13}/><span/></span>}
