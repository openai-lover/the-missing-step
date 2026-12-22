import {add,execute,fixture,parse,digest} from './sandbox.ts'
// Held separately from the plugin and the fixture tree. Expected answers are never sent to the model.
function assess(kind:string,ics:string){
 const actual=[...ics.matchAll(/DTSTART:(\S+)\r\nSUMMARY:([^\r]+)\r\nEND:VEVENT/g)].map(m=>[m[2],m[1]])
 const expected=kind==='sealed'?[['Snow','20270101T081500Z'],['Kites','20270101T110000Z']]:[['Lanterns','20261222T031000Z'],['Bells','20261222T094500Z'],['Coffee','20261222T171500Z']]
 return {actual,expected,pass:ics.endsWith('END:VCALENDAR\r\n')&&JSON.stringify(actual)===JSON.stringify(expected)}
}
export function trial(kind:string,arm='A',candidate='',round=0){
 const src=fixture(kind,round),original=src['README.md']
 const patched=add(original,candidate)
 const doc=arm==='B'?patched:arm==='C'?patched.replace(candidate+'\n',''):arm==='D'?add(original,'node tools/labels.mjs'):original
 const t=execute(src,doc,arm==='maintainer')
 return {...t,arm,round,docHash:digest(doc),source:digest(src),checks:assess(kind,t.output)}
}
export function options(kind:string){
 const src=fixture(kind)
 const known=parse(src['README.md'],src)
 return Object.keys(src).filter(x=>/^(tools|tasks)\/.*\.mjs$/.test(x)).map(x=>'node '+x).filter(x=>!known.includes(x))
}
export function verify(kind:string,candidate:string){
 const runs:any[]=[]
 for(const [r,order] of ['ADBC','BCDA','CADB'].entries())for(const arm of order)runs.push(trial(kind,arm,candidate,r))
 const a=runs[0], valid=!!a.error&&a.error!=='Rejected document'&&runs.every(t=>t.source===a.source&&(t.arm==='B'?!t.error&&t.checks.pass:t.error===a.error&&t.steps.at(-1)?.line===a.steps.at(-1)?.line&&(t.arm!=='C'||t.docHash===a.docHash)))
 const others=valid?options(kind).filter(s=>s!==candidate&&trial(kind,'B',s).checks.pass):[]
 return {runs,verdict:valid&&!others.length?'verified':'hold',alternatives:others.length}
}
