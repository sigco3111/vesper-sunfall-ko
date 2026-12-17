const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(()=>{
   qa.hold=true;qa.hud.visibility(true)
   qa.state.intro=0
   qa.state.q.identity()
   qa.step(.48)
 })
 const close=async(name,t,x,y,z,tx=0,ty=0,tz=0,fov=32)=>{
   const info=await p.evaluate(([t,x,y,z,tx,ty,tz,fov])=>{
     qa.step(t)
     const {e,beast}=qa,c=e.camera,b=beast.head.skull
     const at=(x,y,z)=>b.position.clone().set(x,y,z).applyMatrix4(b.matrixWorld)
     c.position.copy(at(x,y,z))
     c.lookAt(at(tx,ty,tz));c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
     e.u.uFocus.value.copy(at(tx,ty,tz))
     return {time:+qa.time.toFixed(2),fight:qa.state.fight,jaw:beast.head.jaw.rotation.x,angles:beast.head.mane.slice(0,5).map(m=>+m.pivot.rotation.y.toFixed(2)),
       length:beast.head.mane.slice(0,5).map(m=>+m.plate.position.z.toFixed(3))}
   },[t,x,y,z,tx,ty,tz,fov])
   console.log(name,JSON.stringify(info))
   await p.waitForTimeout(185)
   await snap(filename+'-'+name)
   return info
 }
 const run=await close('cheeks',.14,2.544,.421,-.756,.29,.018,-.066)
 await p.evaluate(()=>qa.dispatch('form3'))
 await close('release',.471,2.892,.462,-2.023,.25,.07,-.25)
 await close('pivot',.241,2.796,.562,-2.313,.28,.114,-.173)
 await close('extend',.189,2.3,.63,-2.3,.51,.096,-.18)
 const call=await close('call',.293,2.6,.533,-3.513,.24,-.053,.14)
 const fight=await close('finish',.736,2.74,.831,-2.821,.51,.028,.14)
 const crown=await close('crown',.274,0,.462,-4.831,0,.104,-.06)
 assert(call.jaw<crown.jaw-.212)
 await close('front',.271,.14,.61,-6.239,0,.167,.18,44)
 await close('side',.138,3.43,.223,.014,.389,.104,-.074)
 await close('rails',.056,1.576,.311,1.72,.829,.112,.127,47)
 assert(fight.angles.every((v,i)=>Math.abs(v)>Math.abs(run.angles[i])+.63))
 assert(fight.length.every((v,i)=>v>run.length[i]+.25))
}
