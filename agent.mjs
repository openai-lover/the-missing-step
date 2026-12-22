import {spawn,spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
const root=import.meta.dirname
const [llama,gguf,cli,dir,...fixtures]=process.argv.slice(2).map((s,i)=>i<4?path.resolve(s):s)
const base='http://127.0.0.1:18765',key=randomUUID()
fs.mkdirSync(dir,{recursive:true})
const server=spawn(llama,['-m',gguf,'--host','127.0.0.1','--port','18765','-c','24576','-np','1','--alias','qwen3-local','-ngl','99','--jinja','--temp','0','--seed','31','--no-webui'],{windowsHide:true,env:{...process.env,LLAMA_API_KEY:key},stdio:['ignore','ignore',fs.openSync(path.join(dir,'engine.log'),'w')]})
try {
 for(let i=0;i<60;i++){
  const ok=await fetch(base+'/health',{headers:{Authorization:'Bearer '+key}}).then(r=>r.ok).catch(()=>false)
  if(ok)break
  if(i===59||server.exitCode!=null)throw Error('Model failed to start')
  await new Promise(r=>setTimeout(r,1000))
 }
 const tools=["read_docs","inspect_tree","run_recipe","compare_runs","propose_line","request_replay"]
 const config={models:{mode:'replace',providers:{bench:{baseUrl:base+'/v1',apiKey:key,api:'openai-completions',models:[{id:'qwen3-local',name:'Qwen3 local',contextWindow:24576,maxTokens:2048,reasoning:false}]}}},agents:{defaults:{model:{primary:'bench/qwen3-local'},contextInjection:'never'}},tools:{profile:'full',toolSearch:false,allow:tools},plugins:{allow:['missing-step'],load:{paths:[path.join(root,'plugin')]},entries:{'missing-step':{enabled:true}}}}
 const cfg=path.join(dir,'session.json')
 fs.writeFileSync(cfg,JSON.stringify(config))
 for(const f of fixtures){
 const d=path.join(dir,f)
 fs.mkdirSync(d)
 fs.mkdirSync(path.join(d,'empty'));fs.mkdirSync(path.join(d,'state'))
 const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(path|systemroot|windir|temp|tmp|comspec|pathext|systemdrive|programfiles)$/i.test(k))),HOME:d,USERPROFILE:d,OPENCLAW_HOME:d,OPENCLAW_STATE_DIR:path.join(d,'state'),OPENCLAW_CONFIG_PATH:cfg,OPENCLAW_NO_RESPAWN:'1',OPENCLAW_DISABLE_BONJOUR:'1',REVIEWED_RUNNER:path.join(root,'tool.mjs'),FIXTURE:f,AUDIT_DIR:d}
 const task=fs.readFileSync(path.join(root,'skills/missing-step/SKILL.md'),'utf8')
 const res=spawnSync(process.execPath,[cli,'agent','exec','--state-dir',path.join(d,'state'),'--config',cfg,'--cwd',path.join(d,'empty'),'--code-mode','direct','--thinking','off','--json','--timeout','160','Resolve this onboarding report.\n'+task],{env,encoding:'utf8',windowsHide:true,timeout:210000,maxBuffer:10000000})
 for(const k of ['stdout','stderr'])fs.writeFileSync(path.join(d,k+'.txt'),(res[k]||'').replaceAll(key,'[redacted]'))
 console.log(f,res.status,fs.existsSync(path.join(d,'calls.jsonl'))?'tool log written':'no calls',res.error?.message||'')
 if(res.status!==0)break
 }
}finally{server.kill();const cfg=path.join(dir,'session.json');if(fs.existsSync(cfg))fs.writeFileSync(cfg,fs.readFileSync(cfg,'utf8').replaceAll(key,'ephemeral'))}
