// The Vite build in dist/ can also be served as a normal static webpage.
// Write a separate, portable HTML with every distribution asset embedded.
import { readdir,readFile,writeFile,mkdir } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const location=resolve(root,'dist')
let html=await readFile(resolve(location,'index.html'),'utf8')
const bundle=await readdir(resolve(location,'assets'))
const js=bundle.filter(p=>p.endsWith('.js')),css=bundle.filter(p=>p.endsWith('.css'))
if(js.length!==1||css.length!==1||bundle.length!==2)throw Error('Expected one CSS file and one JavaScript bundle, found '+bundle.join(', '))
const assets=await Promise.all([js[0],css[0]].map(file=>readFile(resolve(location,'assets',file),'utf8')))
const licenses=await Promise.all((await readdir(resolve(root,'licenses'))).sort().map(async file=>{
 return file+'\n'+await readFile(resolve(root,'licenses',file),'utf8')
}))
const code=assets[0].replace(/<\/script/gi,'<\\/script')
const style=assets[1].replace(/<\/style/gi,'<\\/style')
html=html.replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/i,'')
html=html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/i,()=>'<style>'+style+'</style>')
if(html.includes('./assets/')||html.includes('/src/main.tsx')||!html.includes(style))throw Error('A resource was not embedded')
html=html.replace('</body>',()=>'<script type="module">'+code+'</script>\n</body>')
html+='\n<!-- Third-party licenses\n'+licenses.join('\n\n').replaceAll('--','- -')+'\n-->\n'
const out=resolve(process.argv[2]||resolve(root,'release','Teyvat-False-Sky.html'))
await mkdir(dirname(out),{recursive:true})
await writeFile(out,html)
console.log('Wrote',out,Math.ceil(Buffer.byteLength(html)/1024),'KiB')
