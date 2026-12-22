import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const tools={
 read_docs:['Read the setup guide and derive the initial plan.',[]],
 run_recipe:['Run README. Use mode original first, then trial with a single additional literal node command.', ['mode','line']],
 compare_runs:['Compare file inventories on maintainer and fresh runs.',[]],
 inspect_tree:['View the reviewed source, package scripts, inputs and file list after failure.',[]],
 propose_line:['Nominate a tested one-line insertion, or use HOLD for no fix. Cite an observation.', ['line','evidence']],
 request_replay:['Independently score the nominated insertion across twelve fresh runs. After HOLD record a no-change decision.',[]]
}
export default {id:'missing-step',name:'Missing Step',register(api){
 for(const [name,[description,fields]] of Object.entries(tools)){
 const properties=Object.fromEntries(fields.map(k=>[k,k==='mode'?{type:'string',enum:['original','trial']}:{type:'string',description:k==='line'?'Exact node command, empty for original, HOLD only for propose_line':'Brief observed evidence'}]))
 api.registerTool({name,label:name,description,parameters:{type:'object',properties,required:fields,additionalProperties:false},
 async execute(id,args){
 const text=execFileSync(process.execPath,[process.env.REVIEWED_RUNNER],{input:JSON.stringify({name,args}),encoding:'utf8',timeout:15000,windowsHide:true})
 return {content:[{type:'text',text}],details:JSON.parse(text)}
 }})
 }
}}
