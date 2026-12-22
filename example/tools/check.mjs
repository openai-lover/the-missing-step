import fs from 'node:fs';
if(!fs.readFileSync('events.csv','utf8').startsWith('name,local,zone'))throw Error('Bad header');
console.log('CSV ready');
