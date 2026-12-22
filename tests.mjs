import './probe.mjs'
import {fixture,parse} from './sandbox.ts'
import {trial,verify,options} from './verifier.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const round=Number(process.argv[2]??2)
let table=[]
for(const k of ['missing','ok','invalid','outage','two','corrupt','denied','flaky','ambiguous','sealed'].slice(0,[7,9,10][round])){
 const a=trial(k),candidates=a.error&&a.error!=='Rejected document'?options(k):[]
 const results=candidates.map(line=>({line,...verify(k,line)}))
 const winners=results.filter(v=>v.verdict==='verified')
 const verdict=winners.length===1?'patch':!a.error&&a.checks.pass?'unchanged':'hold'
 table.push({fixture:k,error:a.error,outputValid:a.checks.pass,verdict,patch:winners[0]?.line||null,checks:results.reduce((n,v)=>n+v.runs.length,0)})
 assert.equal(verdict,k==='missing'?'patch':k==='ok'?'unchanged':'hold')
 if(k==='missing')assert.equal(winners[0].runs.filter(t=>t.checks.pass).length,3)
 if(k==='denied')assert.equal(a.steps.length,0)
 if(k==='corrupt')assert(!a.error&&!a.checks.pass)
}
console.table(table)
const record={round,table,falsePositives:table.filter(t=>t.fixture!=='missing'&&t.patch).length,holds:table.filter(t=>t.verdict==='hold').length}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(record,null,2))
