import {guest} from './sandbox.ts'
import assert from 'node:assert/strict'
const probes=['process','fetch','WebSocket','require','Deno','XMLHttpRequest','window'].map(k=>guest('console.log(typeof '+k+')',{}).lines[0])
assert(probes.every(k=>k==='undefined'))
for(const p of ['../outside','events.csv','/tmp/out','C:/tmp'])assert.equal(guest('fs.writeFileSync('+JSON.stringify(p)+',"x")',{}).error,'Write denied')
assert.equal(guest('fs.readFileSync("/etc/example")',{}).error,'Missing input')
console.log('PASS • no network/process/host imports • read and write boundary enforced')
