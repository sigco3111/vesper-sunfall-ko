const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 const result=await p.evaluate(()=>{
   qa.hold=true;qa.hud.visibility(true)
   const {state:s,land,beast,effects}=qa
   const tree=land.solids.find(t=>t.tree&&t.x===11.92)
   const y=tree.base+(tree.crown-tree.base)*.813
   const x=tree.x+tree.dx*(tree.y-tree.base)
   const z=tree.z+tree.dz*(tree.y-tree.base)
   s.intro=0;s.yaw=0
   s.p.set(0,66,46);qa.dispatch('form2');qa.step(1.216)
   s.p.set(x-7.518,y-2.75,z+6.47);s.vel.set(0,0,-14)
   qa.chase.reset(s)
   for(let t=0;t<72&&tree.leafTime<0;t++)qa.step(.01,{drive:1})
   const gust=effects.rustle.gusts.find(g=>g.time===tree.leafTime)
   return {at:s.p.toArray(),tree:[x,y,z],age:tree.leafTime,offset:x-s.p.x,
     gust:gust?.origin.toArray(),push:gust?.push.toArray(),side:gust?.origin.x-s.p.x,
     n:effects.fx.filter(f=>f.kind===4).length,events:qa.events.map(e=>e[0])}
 })
 console.log(result)
 const observe=async(label,step)=>{
   await p.evaluate(t=>qa.step(t,{drive:1}),step)
   await p.waitForTimeout(143)
   await snap(filename+'-'+label)
   return p.evaluate(()=>{
     const {u}=qa.e
     return {count:u.uCanopyCount.value,push:u.uCanopyPush.value.map(v=>v.length())}
   })
 }
 const fast=await observe('touch',.074)
 console.log(fast)
 await observe('pass',.093)
 const late=await observe('recover',1.28)
 console.log(late)
 assert(result.age>0&&result.offset>7.4&&result.side>5.2&&result.n>=16)
 assert(fast.count>0&&Math.max(...fast.push)>.42)
 assert(result.events.includes('rustle')&&!result.events.includes('brush'))
 assert(late.count===0)
}
