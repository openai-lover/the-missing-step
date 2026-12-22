import fs from 'node:fs';
try {
 const map=JSON.parse(fs.readFileSync('regional.idx','utf8'));
 const rows=fs.readFileSync('events.csv','utf8').trim().split(/\r?\n/).slice(1).map(row=>{
  const [title,local,zone]=row.split(',');
  if (!Number.isFinite(map[zone])) throw Error();
  const utc=new Date(Date.parse(local+'Z')-map[zone]*60000).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z';
  return 'BEGIN:VEVENT\r\nUID:'+title+'@almanac.invalid\r\nDTSTAMP:20261201T000000Z\r\nDTSTART:'+utc+'\r\nSUMMARY:'+title+'\r\nEND:VEVENT';
 }).sort((a,b)=>a.split('DTSTART:')[1].localeCompare(b.split('DTSTART:')[1]));
 fs.writeFileSync('events.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Almanac//EN',...rows,'END:VCALENDAR',''].join('\r\n'));
 console.log('Written events.ics');
} catch {throw Error('Calendar unavailable');}
