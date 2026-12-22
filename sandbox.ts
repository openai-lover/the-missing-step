import {getQuickJS} from 'quickjs-emscripten'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./example/',import.meta.url))
const base=Object.fromEntries(readdirSync(root,{recursive:true,encoding:'utf8'}).filter(p=>/\.(json|csv|md|mjs)$/.test(p)).map(p=>[p.replaceAll('\\','/'),readFileSync(root+p,'utf8').replaceAll('\r\n','\n')]))
const Q=await getQuickJS()
export function guest(program:string, files:Record<string,string>){
 const vm=Q.newContext(), end=Date.now()+1000
 vm.runtime.setMemoryLimit(16*1024*1024)
 vm.runtime.setInterruptHandler(()=>Date.now()>end)
 try{
  // No filesystem, WASI, process, network, eval bridge or host functions are provided.
  const code='(()=>{const files='+JSON.stringify(files)+',lines=[];'+
   'const fs={readFileSync(p){if(!Object.hasOwn(files,p))throw Error("Missing input");return files[p]},writeFileSync(p,v){if(!/^[a-z0-9-]+[.](idx|tmp|ics)$/.test(p))throw Error("Write denied");files[p]=String(v)}};const console={log(x){lines.push(String(x))}};let error="";try{'+
   program.replace("import fs from 'node:fs';","")+'\n}catch(e){error=e.message}return JSON.stringify({files,lines,error})})()'
  const out=vm.evalCode(code)
  if(out.error){const err=vm.dump(out.error);out.error.dispose();throw Error(err.message)}
  const result=JSON.parse(vm.getString(out.value));out.value.dispose();return result
 } finally {vm.dispose()}
}
export function fixture(kind='missing',round=0){
 let src={...base}
 if(kind==='sealed'){
  src=Object.fromEntries(Object.entries(src).map(([k,v])=>[k.replace('tools/prepare-calendar','tasks/compile').replace('tools/prepare-cache','tasks/warm').replace('bin/export','app/print'),v.replaceAll('regional.idx','lookup.idx').replaceAll('tools/prepare-calendar','tasks/compile').replaceAll('tools/prepare-cache','tasks/warm').replaceAll('bin/export','app/print')]))
  src['events.csv']='name,local,zone\nKites,2027-01-01T11:00:00,GMT\nSnow,2027-01-01T17:15:00,KST'
  src['lookup.idx']=src['zones.json']
  src['app/print.mjs']=src['app/print.mjs'].replace('try {','try { if(fs.readFileSync("service.json","utf8")!=="up")throw Error();')
  src['service.json']='down'
 }
 if(kind==='invalid')src['events.csv']=src['events.csv'].replace(',KST',',XYZ')
 if(kind==='outage'||kind==='flaky'&&round%2===0)src['bin/export.mjs']=src['bin/export.mjs'].replace('try {','try { throw Error();')
 if(kind==='two')src['bin/export.mjs']=src['bin/export.mjs'].replace('try {',"try { fs.readFileSync('colours.tmp','utf8');")
 if(kind==='corrupt')src['bin/export.mjs']=src['bin/export.mjs'].replace('...rows','...rows.slice(1)')
 if(kind==='denied')src['README.md']=src['README.md'].replace('node tools/check.mjs','node tools/check.mjs && printenv')
 if(kind==='ambiguous')src['tools/reindex.mjs']=src['tools/prepare-calendar.mjs']
 if(['ok','invalid','outage','flaky','corrupt'].includes(kind))src['README.md']=add(src['README.md'],'node tools/prepare-calendar.mjs')
 return Object.freeze(src)
}
export const digest=(o:any)=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
export function add(md:string,line:string){return md.replace(/^(node (?:bin|app)\/.*)$/m,line+'\n$1')}
export function parse(md:string,src:Record<string,string>){
 const blocks=[...md.matchAll(/^\x60{3}sh\n([\s\S]*?)^\x60{3}$/gm)]
 if(blocks.length!==1)throw Error('Rejected document')
 const steps=blocks[0][1].trim().split('\n')
 if(!steps.length||steps.length>8||steps.some(l=>!/^node (tools|tasks|bin|app)\/[a-z-]+\.mjs$/.test(l)||!Object.hasOwn(src,l.slice(5))))throw Error('Rejected document')
 return steps
}
export function execute(src:Record<string,string>,md:string,maintainer=false){
 const started=performance.now()
 let files={...src,'README.md':md},steps:any[]=[],error=''
 if(maintainer)files['regional.idx']=src['zones.json']
 try{
  for(const line of parse(md,src)){
   const got=guest(src[line.slice(5)],files)
   files=got.files;error=got.error
   steps.push({line,log:got.lines,error})
   if(error)break
  }
 }catch(e){error=String((e as Error).message)}
 return {steps,error,output:files['events.ics']||'',files:Object.keys(files).filter(f=>!Object.hasOwn(src,f)),ms:+(performance.now()-started).toFixed(2)}
}
