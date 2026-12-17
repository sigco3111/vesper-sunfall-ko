const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>qa.hold=true)
 await snap()
 const data=await p.evaluate(()=>{
   const {land,state:s}=qa
   const tree=land.solids.find(s=>s.tree&&s.x===11.92)
   const dir=Math.atan2(tree.x+tree.dx*1.5,-tree.z-tree.dz*1.5)
   s.intro=0;s.yaw=dir
   qa.chase.reset(s)
   qa.step(.4)
   for(let i=0;i<354&&!qa.events.some(e=>e[0]==='brush');i++)qa.step(.01,{drive:1,boost:true})
   const p=s.p
   return {n:qa.trees.population.length,rocks:land.solids.filter(s=>s.name==='Boulder').length,at:p.toArray(),distance:Math.hypot(p.x-tree.x,p.z-tree.z),tree,events:qa.events,leaves:qa.effects.fx.filter(f=>f.kind===4).length}
 })
 console.log(data)
 await p.evaluate(()=>qa.step(.193))
 await p.waitForTimeout(195)
 await snap(filename+'-impact')
 await p.evaluate(()=>{
   qa.chase.yaw=qa.state.yaw-1.38;qa.chase.manual=999
   qa.step(.297)
 })
 await p.waitForTimeout(116)
 await snap(filename+'-brush')
 assert(data.events.some(e=>e[0]==='brush')&&data.leaves>=20&&data.distance>1.25)
 const pos=await p.evaluate(()=>{
   qa.dispatch('form2')
   qa.step(2.416,{up:true,drive:1})
   return qa.state.p.toArray()
 })
 assert(pos[1]>data.at[1]+8.)
 await p.waitForTimeout(193)
 await snap(filename+'-release')
}
