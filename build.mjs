import fs from 'node:fs'
import path from 'node:path'
import Ajv from 'ajv'
import {trial,verify} from './verifier.ts'
const [session,extra]=process.argv.slice(2)
const calls=(d)=>fs.readFileSync(path.join(d,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse)
const raw=calls(session), negative=calls(extra)
const line=raw.findLast(t=>t.name==='propose_line')?.result.nomination
if(!line||!raw.some(t=>t.result.verdict==='verified'))throw Error('No verified agent patch')
const v=JSON.parse(fs.readFileSync(path.join(session,'replay.json')))
const c=v.runs.find(r=>r.arm==='C'), b=v.runs.find(r=>r.arm==='B')
const schema={type:'object',required:['line','source','verdict','passes','runs','engine'],properties:{line:{type:'string',pattern:'^node (tools|tasks)/[a-z-]+[.]mjs$'},source:{type:'string',pattern:'^[0-9a-f]{64}$'},verdict:{const:'verified'},passes:{const:3},runs:{const:12},engine:{type:'string'}}}
const manifest={line,source:b.source,verdict:v.verdict,passes:v.runs.filter(r=>r.checks.pass).length,runs:v.runs.length,engine:'QuickJS WASM 0.32.0 / Node '+process.version,agent:'OpenClaw 2026.12.17',model:'Qwen3-4B-Instruct-2507 Q4_K_M',order:'ADBC BCDA CADB',tz:'UTC via ISO Z',locale:'fixed ISO dates',seed:31,fresh:'zero host mounts, new VM per command, new object store per run'}
if(!new Ajv().validate(schema,manifest)||!trial('missing','maintainer').checks.pass||verify('missing',line).verdict!=='verified')throw Error('Evidence changed')
const counter='Second tree · '+(negative.findLast(t=>t.result.reason)?'No README change • verification guard stopped the agent':negative.findLast(t=>t.result.verdict)?.result.verdict||'No README change • verifier hold, session inconclusive')+'\n'+negative.filter((c,i)=>c.name==='run_recipe'&&!c.result.denied&&negative.findIndex(x=>x.name==='run_recipe'&&x.args.line===c.args.line)===i).slice(0,5).map(c=>[c.args.line||'Original',c.result.error||c.result.observation||c.result.denied].join('    ')).join('\n')
const summary=raw.map(t=>String(t.id).padStart(2,'0')+'   '+t.name+'   '+(t.args.line||'')+'   '+(t.result.error||t.result.observation||t.result.verdict||(t.result.success?'Calendar created':'') )).join('\n')
const data={line,c,calendar:b.checks.actual,summary,raw,counter}
const html=fs.readFileSync('plate.html','utf8').replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
const folder='runs/primary/'
fs.mkdirSync(folder,{recursive:true})
for(const [name,x] of Object.entries({'manifest.json':manifest,'manifest.schema.json':schema,'steps.jsonl':v.runs.map(r=>JSON.stringify(r)).join('\n'),'stdout.txt':v.runs.map(r=>r.arm+' '+r.round+' '+r.steps.flatMap(s=>s.log).join(' / ')+' '+r.error+' '+r.ms+' ms').join('\n'),'expected-vs-actual.json':v.runs.map(t=>t.checks),'readme.diff':'--- a/README.md\n+++ b/README.md\n@@ -5,2 +5,3 @@\n node tools/labels.mjs\n+'+line+'\n node bin/export.mjs\n','report.html':html,'events.ics':b.output,'openclaw.json':raw,'counterexample.json':negative}))fs.writeFileSync(folder+name,typeof x==='string'?x:JSON.stringify(x,null,2))
console.log(manifest,summary,counter)
