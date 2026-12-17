// Run each scenario with a separate Chrome profile and save the logs and frames.
const {spawnSync}=require('node:child_process')
const {mkdirSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const all=['live','quest','aperture','persistence','skim','shift','gamepad','touch','interface','lens',
  'archive','steps','grounding','leaves','cliff','release','tower','rotunda','forest','rustle','deck','reflections','nocturne','falls','mane','market','orangery','quay','sluice','nape','coverage']
const names=process.argv.length>2?process.argv.slice(2):all
const problems=[]
mkdirSync('artifacts',{recursive:true})
for(const name of names){
  if(!all.includes(name))throw new Error('Unrecognized scenario '+name)
  const start=Date.now()
  const env={...process.env,PAGE:'Vesper.html',W:'1280',H:'720',DPR:'1',TOUCH:''}
  if(name==='touch')Object.assign(env,{TOUCH:'1',DPR:'1.4',W:'844',H:'390'})
  const result=spawnSync(process.execPath,['qa/capture.cjs','check-'+name,'qa/'+name+'.cjs'],
    {encoding:'utf8',env,timeout:120000})
  const log=result.stdout+result.stderr+(result.error?.message||'')
  writeFileSync(join('artifacts',name+'.log'),log)
  console.log(result.status===0?'PASS':'FAIL',name,((Date.now()-start)/1000).toFixed(1)+'s')
  if(result.status!==0){
    problems.push(name)
    console.error(log.slice(-1080))
  }
}
console.log(names.length-problems.length+'/'+names.length+' scenarios passed')
if(problems.length)process.exitCode=1
