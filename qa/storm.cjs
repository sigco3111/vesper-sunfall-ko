const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const {flyStage,stages}=await import('./traverse.mjs')
  await p.evaluate(()=>{qa.hold=true})
  for(let stage of stages.slice(0,7))console.log(await p.evaluate(flyStage,stage))
  const step=async(seconds,attack=false,key='')=>{
    const state=await p.evaluate(([seconds,attack,key])=>{
      if(key)qa.dispatch(key)
      qa.step(seconds,{attack})
      const f=qa.game.enemies[3]
      return [f.state,f.life,qa.state.health,qa.game.shock?.r,qa.events.slice(-3).map(x=>x[0])]
    },[seconds,attack,key])
    console.log(state)
    return state
  }
  const snapTag=async name=>{await p.waitForTimeout(435);await snap(filename+'-'+name)}
  await step(1.76,false,'form3')
  await snapTag('land')
  await step(.98,false,'pulse')
  for(let i=0;i<23;i++){
    if((await step(.184,true))[0]==='charge')break
  }
  assert.equal((await step(.673))[0],'charge')
  await snapTag('wind')
  await step(.83)
  await snapTag('rush')
  await step(.62)
  await snapTag('hit')
  await step(2.1,true)
  await snapTag('fight')
}
