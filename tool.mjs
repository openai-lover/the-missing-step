import fs from 'node:fs'
import path from 'node:path'
import {fixture,parse} from './sandbox.ts'
import {trial,options,verify} from './verifier.ts'
const {name,args}=JSON.parse(fs.readFileSync(0,'utf8')), kind=process.env.FIXTURE||'missing',dir=process.env.AUDIT_DIR
const log=path.join(dir,'calls.jsonl')
const history=fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n').map(s=>JSON.parse(s)):[]
const prev=k=>history.findLast(t=>t.name===k&&!t.result.denied)
const src=fixture(kind), line=args.line||''
function go(){
 if(name==='read_docs')return {guide:src['README.md'],steps:parse(src['README.md'],src)}
 if(!prev('read_docs'))return {denied:'Call read_docs first'}
 if(name==='run_recipe'&&args.mode==='original'){
 const a=trial(kind);return {error:a.error,steps:a.steps,files:a.files}
 }
 if(!history.some(c=>c.args.mode==='original'&&c.result.error))return {denied:'Need original failure'}
 if(name==='inspect_tree')return src
 if(name==='compare_runs')return {maintainer:trial(kind,'maintainer').files,fresh:trial(kind).files}
 if(name==='run_recipe'&&args.mode==='trial'){
 if(!options(kind).includes(line)||new Set(history.filter(h=>h.args.mode==='trial').map(h=>h.args.line).concat([line])).size>3)return {denied:'Use one unlisted setup command from this fixture. Three candidates maximum.'}
 const b=trial(kind,'B',line);return {line,error:b.error,calendar:b.output,success:!b.error&&!!b.output}
 }
 if(name==='propose_line'){
 if(line!=='HOLD'&&options(kind).filter(x=>history.some(h=>h.args.mode==='trial'&&!h.result.denied&&h.args.line===x)).length<Math.min(2,options(kind).length))return {denied:'Test another unlisted node setup command as a control before proposing.'}
 if(line!=='HOLD'&&!history.some(h=>h.args.mode==='trial'&&h.args.line===line&&h.result.success))return {denied:'Test the exact line first, or HOLD'}
 return {nomination:line,observation:String(args.evidence).slice(0,320)}
 }
 if(name==='request_replay'&&prev('propose_line')){
 const s=prev('propose_line').result.nomination
 if(s==='HOLD')return {verdict:'No README change'}
 const v=verify(kind,s)
 fs.writeFileSync(path.join(dir,'replay.json'),JSON.stringify(v,null,2))
 return {verdict:v.verdict,passes:v.runs.filter(t=>t.checks.pass).map(t=>t.arm),runs:v.runs.length}
 }
 return {denied:'Propose one line or HOLD, then request replay'}
}
const result=history.length>=13?{verdict:'No README change',reason:'Tool budget exhausted. Stop now.'}:go()
fs.appendFileSync(log,JSON.stringify({id:history.length+1,name,args,result})+'\n')
process.stdout.write(JSON.stringify(result))
