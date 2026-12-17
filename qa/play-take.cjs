const fs=require('node:fs')
module.exports=async({p})=>{
  const {flyStage,stages}=await import('./traverse.mjs')
  const {choreography}=await import('./take.mjs')
  const result=await p.evaluate(({pilot,route,stages})=>{
    qa.hold=true
    qa.game.clear();qa.dispatch('return')
    qa.events.length=0
    const fly=(0,eval)('('+pilot+')'),play=(0,eval)('('+route+')')
    const meadow=qa.meadow.update
    let i=0
    qa.meadow.update=function(...args){if(++i%10===0)meadow.apply(this,args)}
    return play(qa,stages,fly)
  },{route:choreography.toString(),pilot:flyStage.toString(),stages})
  if(!result.finished)throw Error('No vault')
  console.log(result.marks,result.t,result.events.slice(-9))
  fs.writeFileSync('artifacts/take-trace.json',JSON.stringify(result))
  delete result.samples
  fs.writeFileSync('qa/take-input.json',JSON.stringify(result,null,1)+'\n')
}
