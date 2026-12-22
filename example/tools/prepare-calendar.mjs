import fs from 'node:fs';
const offsets=JSON.parse(fs.readFileSync('zones.json','utf8'));
fs.writeFileSync('regional.idx',JSON.stringify(offsets));
console.log('Regions indexed');
