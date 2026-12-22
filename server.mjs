import {createServer} from 'node:http'
import fs from 'node:fs'
import {trial} from './verifier.ts'
const p=Number(process.env.PORT||17841),host='127.0.0.1:'+p
const line=JSON.parse(fs.readFileSync(new URL('./runs/primary/manifest.json',import.meta.url))).line
createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host===host&&req.url==='/'&&req.method==='GET'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fs.readFileSync(new URL('./runs/primary/report.html',import.meta.url)))}
 if(req.headers.host===host&&req.url==='/remove'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['x-local-proof']==='1'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(trial('missing','C',line)))}
 res.writeHead(403).end()
}).listen(p,'127.0.0.1',()=>console.log('http://'+host))
