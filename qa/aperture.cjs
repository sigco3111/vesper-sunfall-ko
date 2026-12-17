const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 const {flyStage,stages}=await import('./traverse.mjs')
 await p.evaluate(()=>{
   const {state:s,beast,env,land,game}=qa
   qa.hold=true
   const before=beast.update
   qa.closest={};qa.arrival={}
   beast.update=function(...args){
     const result=before.apply(this,args)
     const i=game.here
     if(i<0)return result
     const site=env.sites[i]
     const b=site.base
     if(Math.abs(s.p.y-b.y)>24)return result
     site.update(qa.time,s.p)
     const center=site.eye.position
     const record=(group,at)=>{
        const key=i+' '+group
        const d=at.distanceTo(center)
        if(qa.closest[key]?.[0]<d)return
        const info=[d,s.p.x-b.x,s.p.y-b.y,s.p.z-b.z,s.fly,qa.time]
        qa.closest[key]=info.map(f=>+f.toFixed(3))
     }
     const sample=(p,bone,group)=>record(group,p.applyMatrix4(bone.matrixWorld))
     const v=(x,y,z)=>s.p.clone().set(x,y,z)
     sample(v(0,.581,.114),beast.trunk,'rider')
     sample(v(0,1.571,0),beast.trunk,'rider')
     sample(v(0,0,-.473),beast.head.skull,'nose')
     for(const {arms,pins} of beast.wings){
       for(const b of arms)sample(v(0,0,0),b,'elbow')
       for(const {base,tip,L} of pins){
         sample(v(0,0,0),base,'elbow')
         sample(v(L,0,0),tip,'wing')
       }
     }
     for(const l of beast.legs)record('foot',v(0,0,0).applyMatrix4(l.paw.matrixWorld))
     return result
   }
 })
 for(const stage of stages.slice(0,9)){
    await p.evaluate(flyStage,stage)
    if(['waystone','falls','cataract','watch','observatory'].includes(stage)){
      await p.waitForTimeout(197)
      await snap(filename+'-'+stage)
    }
 }
 const result=await p.evaluate(()=>qa.closest)
 console.log('distance dx dy dz fly time')
 for(const [key,m] of Object.entries(result))console.log(key,m.join(' '))
 assert.equal(Object.keys(result).length,15)
 for(const item of Object.values(result))assert(item[0]>1.91,JSON.stringify(item))
}
