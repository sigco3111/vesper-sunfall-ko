const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 const {flyStage,stages}=await import('./traverse.mjs')
 await p.evaluate(()=>{qa.hold=true})
 const samples=async(label,time)=>{
   const result=await p.evaluate(dt=>{
      const {chase:c,state:s,e:{camera},env}=qa
      qa.step(dt)
      const eye=env.sites[qa.game.here].eye
      const point=eye.position.clone().project(camera)
      return {screen:point.toArray().map(x=>+x.toFixed(3)),amount:c.reveal?.amount,heading:c.yaw,pitch:c.pitch,dist:c.limit}
   },time)
   await p.waitForTimeout(289)
   await snap(filename+'-'+label)
   console.log(label,result)
   return result
 }
 for(const stage of stages.slice(0,8)){
   await p.evaluate(flyStage,stage)
   if(['waystone','cataract','observatory'].includes(stage)){
     await samples(stage+'-rise',0)
     await samples(stage+'-peak',.886)
     await samples(stage+'-rest',2.08)
   }
 }
 await p.keyboard.down('w')
 await p.evaluate(()=>qa.step(.623,{drive:1}))
 await p.keyboard.up('w')
 const f=await p.evaluate(()=>qa.chase.reveal?.amount||0)
 assert(f<.256)
}
